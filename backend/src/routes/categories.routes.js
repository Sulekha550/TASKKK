const express = require('express');
const { z } = require('zod');
const db = require('../db/pool');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { AppError } = require('../middleware/errorHandler');

const router = express.Router();

const categorySchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(100)
    .regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens')
    .optional(),
  description: z.string().trim().max(500).optional().nullable(),
  icon: z.string().trim().max(60).optional().nullable(),
  is_active: z.boolean().optional(),
});

function toSlug(name) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

router.get('/', async (req, res, next) => {
  try {
    const includeInactive = req.query.includeInactive === 'true';
    const whereClause = includeInactive ? '' : 'WHERE c.is_active = TRUE';

    const result = await db.query(
      `SELECT c.id, c.name, c.slug, c.description, c.icon, c.is_active, c.created_at,
              COUNT(s.id)::int AS service_count
       FROM categories c
       LEFT JOIN services s ON s.category_id = c.id AND s.is_active = TRUE
       ${whereClause}
       GROUP BY c.id
       ORDER BY c.name ASC`
    );

    return res.status(200).json({ categories: result.rows });
  } catch (err) {
    return next(err);
  }
});

router.post(
  '/',
  authenticate,
  authorize('ADMIN'),
  validate(categorySchema),
  async (req, res, next) => {
    try {
      const { name, slug, description, icon, is_active } = req.body;
      const finalSlug = slug || toSlug(name);

      const result = await db.query(
        `INSERT INTO categories (name, slug, description, icon, is_active)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [
          name,
          finalSlug,
          description || null,
          icon || 'sparkles',
          is_active ?? true,
        ]
      );

      return res.status(201).json({ category: result.rows[0] });
    } catch (err) {
      return next(err);
    }
  }
);

router.put(
  '/:id',
  authenticate,
  authorize('ADMIN'),
  validate(categorySchema.partial()),
  async (req, res, next) => {
    try {
      const { id } = req.params;
      const existing = await db.query('SELECT * FROM categories WHERE id = $1', [
        id,
      ]);
      if (existing.rows.length === 0) {
        throw new AppError('Category not found.', 404);
      }

      const current = existing.rows[0];
      const nextName = req.body.name ?? current.name;
      const nextSlug = req.body.slug ?? (req.body.name ? toSlug(nextName) : current.slug);

      const result = await db.query(
        `UPDATE categories
         SET name = $1,
             slug = $2,
             description = $3,
             icon = $4,
             is_active = $5,
             updated_at = NOW()
         WHERE id = $6
         RETURNING *`,
        [
          nextName,
          nextSlug,
          req.body.description !== undefined ? req.body.description : current.description,
          req.body.icon !== undefined ? req.body.icon : current.icon,
          req.body.is_active !== undefined ? req.body.is_active : current.is_active,
          id,
        ]
      );

      return res.status(200).json({ category: result.rows[0] });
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
      const linked = await db.query(
        'SELECT COUNT(*)::int AS cnt FROM services WHERE category_id = $1',
        [id]
      );
      if (linked.rows[0]?.cnt > 0) {
        const result = await db.query(
          `UPDATE categories SET is_active = FALSE, updated_at = NOW() WHERE id = $1 RETURNING *`,
          [id]
        );
        if (result.rows.length === 0) {
          throw new AppError('Category not found.', 404);
        }
        return res.status(200).json({
          message: 'Category deactivated because it has linked services.',
          category: result.rows[0],
        });
      }

      const result = await db.query(
        'DELETE FROM categories WHERE id = $1 RETURNING id',
        [id]
      );
      if (result.rows.length === 0) {
        throw new AppError('Category not found.', 404);
      }
      return res.status(200).json({ message: 'Category deleted.' });
    } catch (err) {
      return next(err);
    }
  }
);

module.exports = router;
