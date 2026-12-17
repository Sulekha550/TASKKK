const express = require('express');
const { z } = require('zod');
const db = require('../db/pool');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { AppError } = require('../middleware/errorHandler');

const router = express.Router();

const serviceCreateSchema = z.object({
  category_id: z.string().uuid('Valid category_id is required'),
  name: z.string().trim().min(2).max(150),
  description: z.string().trim().min(5).max(2000),
  price: z.coerce.number().nonnegative(),
  duration_minutes: z.coerce.number().int().positive().max(1440),
  image_url: z.string().trim().url().optional().nullable().or(z.literal('')),
  is_active: z.boolean().optional(),
});

const serviceUpdateSchema = serviceCreateSchema.partial();

router.get('/', async (req, res, next) => {
  try {
    const { category, q, includeInactive } = req.query;
    const conditions = [];
    const params = [];

    if (includeInactive !== 'true') {
      conditions.push('s.is_active = TRUE');
      conditions.push('c.is_active = TRUE');
    }

    if (category && String(category).trim() !== '') {
      params.push(String(category).trim());
      const idx = params.length;
      conditions.push(
        `(c.id::text = $${idx} OR LOWER(c.slug) = LOWER($${idx}) OR LOWER(c.name) = LOWER($${idx}))`
      );
    }

    if (q && String(q).trim() !== '') {
      params.push(`%${String(q).trim()}%`);
      const idx = params.length;
      conditions.push(
        `(s.name ILIKE $${idx} OR s.description ILIKE $${idx} OR c.name ILIKE $${idx})`
      );
    }

    const whereSql =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await db.query(
      `SELECT s.id, s.category_id, s.name, s.description, s.price::float AS price,
              s.duration_minutes, s.image_url, s.is_active, s.created_at, s.updated_at,
              c.name AS category_name, c.slug AS category_slug, c.icon AS category_icon,
              COALESCE(rev.avg_rating, 0)::float AS avg_rating,
              COALESCE(rev.review_count, 0)::int AS review_count
       FROM services s
       JOIN categories c ON c.id = s.category_id
       LEFT JOIN (
         SELECT service_id,
                ROUND(AVG(rating) * 10) / 10 AS avg_rating,
                COUNT(*)::int AS review_count
         FROM reviews
         GROUP BY service_id
       ) rev ON rev.service_id = s.id
       ${whereSql}
       ORDER BY c.name ASC, s.name ASC`,
      params
    );

    return res.status(200).json({ services: result.rows });
  } catch (err) {
    return next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await db.query(
      `SELECT s.id, s.category_id, s.name, s.description, s.price::float AS price,
              s.duration_minutes, s.image_url, s.is_active, s.created_at, s.updated_at,
              c.name AS category_name, c.slug AS category_slug, c.icon AS category_icon,
              COALESCE(rev.avg_rating, 0)::float AS avg_rating,
              COALESCE(rev.review_count, 0)::int AS review_count
       FROM services s
       JOIN categories c ON c.id = s.category_id
       LEFT JOIN (
         SELECT service_id,
                ROUND(AVG(rating) * 10) / 10 AS avg_rating,
                COUNT(*)::int AS review_count
         FROM reviews
         GROUP BY service_id
       ) rev ON rev.service_id = s.id
       WHERE s.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      throw new AppError('Service not found.', 404);
    }

    const reviewsRes = await db.query(
      `SELECT r.id, r.rating, r.comment, r.created_at, u.name AS customer_name
       FROM reviews r
       JOIN users u ON u.id = r.customer_id
       WHERE r.service_id = $1
       ORDER BY r.created_at DESC
       LIMIT 10`,
      [id]
    );

    return res.status(200).json({
      service: result.rows[0],
      reviews: reviewsRes.rows,
    });
  } catch (err) {
    return next(err);
  }
});

router.post(
  '/',
  authenticate,
  authorize('ADMIN'),
  validate(serviceCreateSchema),
  async (req, res, next) => {
    try {
      const {
        category_id,
        name,
        description,
        price,
        duration_minutes,
        image_url,
        is_active,
      } = req.body;

      const catCheck = await db.query(
        'SELECT id FROM categories WHERE id = $1',
        [category_id]
      );
      if (catCheck.rows.length === 0) {
        throw new AppError('Referenced category does not exist.', 400);
      }

      const result = await db.query(
        `INSERT INTO services (category_id, name, description, price, duration_minutes, image_url, is_active)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id, category_id, name, description, price::float AS price, duration_minutes, image_url, is_active, created_at, updated_at`,
        [
          category_id,
          name,
          description,
          price,
          duration_minutes,
          image_url || null,
          is_active ?? true,
        ]
      );

      return res.status(201).json({ service: result.rows[0] });
    } catch (err) {
      return next(err);
    }
  }
);

router.put(
  '/:id',
  authenticate,
  authorize('ADMIN'),
  validate(serviceUpdateSchema),
  async (req, res, next) => {
    try {
      const { id } = req.params;
      const existing = await db.query('SELECT * FROM services WHERE id = $1', [
        id,
      ]);
      if (existing.rows.length === 0) {
        throw new AppError('Service not found.', 404);
      }

      const current = existing.rows[0];
      if (req.body.category_id) {
        const catCheck = await db.query(
          'SELECT id FROM categories WHERE id = $1',
          [req.body.category_id]
        );
        if (catCheck.rows.length === 0) {
          throw new AppError('Referenced category does not exist.', 400);
        }
      }

      const result = await db.query(
        `UPDATE services
         SET category_id = $1,
             name = $2,
             description = $3,
             price = $4,
             duration_minutes = $5,
             image_url = $6,
             is_active = $7,
             updated_at = NOW()
         WHERE id = $8
         RETURNING id, category_id, name, description, price::float AS price, duration_minutes, image_url, is_active, created_at, updated_at`,
        [
          req.body.category_id ?? current.category_id,
          req.body.name ?? current.name,
          req.body.description ?? current.description,
          req.body.price ?? current.price,
          req.body.duration_minutes ?? current.duration_minutes,
          req.body.image_url !== undefined
            ? req.body.image_url || null
            : current.image_url,
          req.body.is_active !== undefined ? req.body.is_active : current.is_active,
          id,
        ]
      );

      return res.status(200).json({ service: result.rows[0] });
    } catch (err) {
      return next(err);
    }
  }
);

router.delete(
  '/:id',
  authenticate,
  authorize('ADMIN'),
  async (req, res, next) => {
    try {
      const { id } = req.params;
      const bookingRef = await db.query(
        'SELECT COUNT(*)::int AS cnt FROM bookings WHERE service_id = $1',
        [id]
      );

      if (bookingRef.rows[0]?.cnt > 0) {
        const result = await db.query(
          `UPDATE services
           SET is_active = FALSE, updated_at = NOW()
           WHERE id = $1
           RETURNING id, name, is_active`,
          [id]
        );
        if (result.rows.length === 0) {
          throw new AppError('Service not found.', 404);
        }
        return res.status(200).json({
          message: 'Service deactivated because it has existing bookings.',
          service: result.rows[0],
        });
      }

      const result = await db.query(
        'DELETE FROM services WHERE id = $1 RETURNING id',
        [id]
      );
      if (result.rows.length === 0) {
        throw new AppError('Service not found.', 404);
      }

      return res.status(200).json({ message: 'Service deleted.' });
    } catch (err) {
      return next(err);
    }
  }
);

module.exports = router;
