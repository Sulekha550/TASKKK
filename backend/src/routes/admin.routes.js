const express = require('express');
const { z } = require('zod');
const db = require('../db/pool');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { AppError } = require('../middleware/errorHandler');

const router = express.Router();

router.use(authenticate, authorize('ADMIN'));

const reassignSchema = z.object({
  provider_id: z.string().uuid('Valid provider_id is required'),
});

router.get('/dashboard', async (_req, res, next) => {
  try {
    const [
      userCountsRes,
      bookingCountsRes,
      categoryChartRes,
      statusChartRes,
      recentBookingsRes,
    ] = await Promise.all([
      db.query(`
        SELECT
          COALESCE(SUM(CASE WHEN role = 'CUSTOMER' THEN 1 ELSE 0 END), 0)::int AS total_users,
          COALESCE(SUM(CASE WHEN role = 'PROVIDER' THEN 1 ELSE 0 END), 0)::int AS total_providers,
          COALESCE(SUM(CASE WHEN role = 'PROVIDER' AND provider_status = 'APPROVED' AND is_active = TRUE THEN 1 ELSE 0 END), 0)::int AS active_providers
        FROM users
      `),
      db.query(`
        SELECT
          COUNT(*)::int AS total_bookings,
          COALESCE(SUM(CASE WHEN status = 'PENDING' THEN 1 ELSE 0 END), 0)::int AS pending_bookings,
          COALESCE(SUM(CASE WHEN status = 'ACCEPTED' THEN 1 ELSE 0 END), 0)::int AS accepted_bookings,
          COALESCE(SUM(CASE WHEN status = 'IN_PROGRESS' THEN 1 ELSE 0 END), 0)::int AS in_progress_bookings,
          COALESCE(SUM(CASE WHEN status = 'COMPLETED' THEN 1 ELSE 0 END), 0)::int AS completed_bookings,
          COALESCE(SUM(CASE WHEN status = 'CANCELLED' THEN 1 ELSE 0 END), 0)::int AS cancelled_bookings,
          COALESCE(SUM(CASE WHEN status = 'COMPLETED' THEN total_price ELSE 0 END), 0)::float AS completed_value
        FROM bookings
      `),
      db.query(`
        SELECT c.name AS category, COUNT(b.id)::int AS bookings
        FROM categories c
        LEFT JOIN services s ON s.category_id = c.id
        LEFT JOIN bookings b ON b.service_id = s.id
        GROUP BY c.id, c.name
        ORDER BY bookings DESC, c.name ASC
      `),
      db.query(`
        SELECT status, COUNT(*)::int AS count
        FROM bookings
        GROUP BY status
        ORDER BY count DESC
      `),
      db.query(`
        SELECT b.id, b.status, b.booking_date, b.time_slot,
               b.total_price::float AS total_price, b.created_at,
               s.name AS service_name,
               cu.name AS customer_name,
               pr.name AS provider_name
        FROM bookings b
        JOIN services s ON s.id = b.service_id
        JOIN users cu ON cu.id = b.customer_id
        LEFT JOIN users pr ON pr.id = b.provider_id
        ORDER BY b.created_at DESC
        LIMIT 8
      `),
    ]);

    return res.status(200).json({
      summary: {
        ...userCountsRes.rows[0],
        ...bookingCountsRes.rows[0],
      },
      charts: {
        byCategory: categoryChartRes.rows,
        byStatus: statusChartRes.rows,
      },
      recentBookings: recentBookingsRes.rows,
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/users', async (req, res, next) => {
  try {
    const roleFilter = req.query.role ? String(req.query.role).toUpperCase() : 'CUSTOMER';
    const result = await db.query(
      `SELECT u.id, u.name, u.email, u.phone, u.role, u.provider_status,
              u.specialty, u.is_active, u.created_at,
              COUNT(b.id)::int AS booking_count
       FROM users u
       LEFT JOIN bookings b ON b.customer_id = u.id
       WHERE u.role = $1
       GROUP BY u.id
       ORDER BY u.created_at DESC`,
      [roleFilter]
    );
    return res.status(200).json({ users: result.rows });
  } catch (err) {
    return next(err);
  }
});

router.get('/providers', async (_req, res, next) => {
  try {
    const result = await db.query(
      `SELECT u.id, u.name, u.email, u.phone, u.role, u.provider_status,
              u.specialty, u.is_active, u.created_at,
              COUNT(DISTINCT b.id)::int AS total_jobs,
              COALESCE(SUM(CASE WHEN b.status = 'COMPLETED' THEN 1 ELSE 0 END), 0)::int AS completed_jobs,
              COALESCE(ROUND(AVG(r.rating) * 10) / 10, 0)::float AS avg_rating
       FROM users u
       LEFT JOIN bookings b ON b.provider_id = u.id
       LEFT JOIN reviews r ON r.provider_id = u.id
       WHERE u.role = 'PROVIDER'
       GROUP BY u.id
       ORDER BY u.created_at DESC`
    );
    return res.status(200).json({ providers: result.rows });
  } catch (err) {
    return next(err);
  }
});

router.patch('/providers/:id/approve', async (req, res, next) => {
  try {
    const result = await db.query(
      `UPDATE users
       SET provider_status = 'APPROVED', is_active = TRUE, updated_at = NOW()
       WHERE id = $1 AND role = 'PROVIDER'
       RETURNING id, name, email, phone, role, provider_status, specialty, is_active`,
      [req.params.id]
    );
    if (result.rows.length === 0) {
      throw new AppError('Provider not found.', 404);
    }
    return res.status(200).json({ provider: result.rows[0] });
  } catch (err) {
    return next(err);
  }
});

router.patch('/providers/:id/suspend', async (req, res, next) => {
  try {
    const result = await db.query(
      `UPDATE users
       SET provider_status = 'SUSPENDED', updated_at = NOW()
       WHERE id = $1 AND role = 'PROVIDER'
       RETURNING id, name, email, phone, role, provider_status, specialty, is_active`,
      [req.params.id]
    );
    if (result.rows.length === 0) {
      throw new AppError('Provider not found.', 404);
    }
    return res.status(200).json({ provider: result.rows[0] });
  } catch (err) {
    return next(err);
  }
});

router.patch(
  '/bookings/:id/reassign',
  validate(reassignSchema),
  async (req, res, next) => {
    try {
      const { provider_id } = req.body;

      const updated = await db.withTransaction(async (client) => {
        const providerRes = await client.query(
          `SELECT id, role, provider_status, is_active
           FROM users WHERE id = $1`,
          [provider_id]
        );
        if (
          providerRes.rows.length === 0 ||
          providerRes.rows[0].role !== 'PROVIDER'
        ) {
          throw new AppError('Target provider not found.', 404);
        }
        if (
          providerRes.rows[0].provider_status !== 'APPROVED' ||
          !providerRes.rows[0].is_active
        ) {
          throw new AppError(
            'Target provider must be APPROVED and active.',
            400
          );
        }

        const bookingRes = await client.query(
          `SELECT id, status, booking_date, time_slot
           FROM bookings WHERE id = $1`,
          [req.params.id]
        );
        if (bookingRes.rows.length === 0) {
          throw new AppError('Booking not found.', 404);
        }
        const booking = bookingRes.rows[0];
        if (booking.status === 'COMPLETED' || booking.status === 'CANCELLED') {
          throw new AppError(
            `Cannot reassign a ${booking.status} booking.`,
            409
          );
        }

        const overlapRes = await client.query(
          `SELECT id FROM bookings
           WHERE provider_id = $1
             AND booking_date = $2
             AND time_slot = $3
             AND status IN ('ACCEPTED', 'IN_PROGRESS')
             AND id <> $4`,
          [provider_id, booking.booking_date, booking.time_slot, booking.id]
        );
        if (overlapRes.rows.length > 0) {
          throw new AppError(
            'Target provider already has an overlapping booking in this slot.',
            409
          );
        }

        const nextStatus = booking.status === 'PENDING' ? 'ACCEPTED' : booking.status;
        const result = await client.query(
          `UPDATE bookings
           SET provider_id = $1,
               status = $2,
               accepted_at = COALESCE(accepted_at, NOW()),
               updated_at = NOW()
           WHERE id = $3
           RETURNING *`,
          [provider_id, nextStatus, booking.id]
        );
        return result.rows[0];
      });

      return res.status(200).json({ booking: updated });
    } catch (err) {
      return next(err);
    }
  }
);

module.exports = router;
