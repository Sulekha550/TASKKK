const express = require('express');
const { z } = require('zod');
const db = require('../db/pool');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { AppError } = require('../middleware/errorHandler');

const router = express.Router();

const createReviewSchema = z.object({
  booking_id: z.string().uuid('Valid booking_id is required'),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).optional().nullable(),
});

router.post(
  '/',
  authenticate,
  authorize('CUSTOMER'),
  validate(createReviewSchema),
  async (req, res, next) => {
    try {
      const { booking_id, rating, comment } = req.body;

      const bookingRes = await db.query(
        'SELECT id, customer_id, provider_id, service_id, status FROM bookings WHERE id = $1',
        [booking_id]
      );
      if (bookingRes.rows.length === 0) {
        throw new AppError('Booking not found.', 404);
      }

      const booking = bookingRes.rows[0];
      if (booking.customer_id !== req.user.id) {
        throw new AppError('You can only review your own bookings.', 403);
      }
      if (booking.status !== 'COMPLETED') {
        throw new AppError(
          'Only completed bookings can receive reviews.',
          400
        );
      }
      if (!booking.provider_id) {
        throw new AppError(
          'Booking does not have an assigned provider.',
          400
        );
      }

      const existingReview = await db.query(
        'SELECT id FROM reviews WHERE booking_id = $1',
        [booking_id]
      );
      if (existingReview.rows.length > 0) {
        throw new AppError(
          'A review has already been submitted for this booking.',
          409
        );
      }

      const insertRes = await db.query(
        `INSERT INTO reviews (booking_id, customer_id, provider_id, service_id, rating, comment)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [
          booking_id,
          req.user.id,
          booking.provider_id,
          booking.service_id,
          rating,
          comment || null,
        ]
      );

      return res.status(201).json({ review: insertRes.rows[0] });
    } catch (err) {
      return next(err);
    }
  }
);

router.get('/', async (req, res, next) => {
  try {
    const { service_id, provider_id } = req.query;
    const conditions = [];
    const params = [];

    if (service_id) {
      params.push(service_id);
      conditions.push(`r.service_id = $${params.length}`);
    }
    if (provider_id) {
      params.push(provider_id);
      conditions.push(`r.provider_id = $${params.length}`);
    }

    const whereSql =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await db.query(
      `SELECT r.id, r.booking_id, r.customer_id, r.provider_id, r.service_id,
              r.rating, r.comment, r.created_at,
              cu.name AS customer_name,
              pr.name AS provider_name,
              s.name AS service_name
       FROM reviews r
       JOIN users cu ON cu.id = r.customer_id
       JOIN users pr ON pr.id = r.provider_id
       JOIN services s ON s.id = r.service_id
       ${whereSql}
       ORDER BY r.created_at DESC`,
      params
    );

    return res.status(200).json({ reviews: result.rows });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
