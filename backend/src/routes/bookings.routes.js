const express = require('express');
const { z } = require('zod');
const db = require('../db/pool');
const {
  authenticate,
  authorize,
  requireApprovedProvider,
} = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { AppError } = require('../middleware/errorHandler');

const router = express.Router();

const createBookingSchema = z.object({
  service_id: z.string().uuid('Valid service_id is required'),
  address_id: z.string().uuid('Valid address_id is required').optional(),
  address: z
    .object({
      label: z.string().trim().min(1).max(60).default('Home'),
      street: z.string().trim().min(3).max(255),
      city: z.string().trim().min(2).max(100),
      state: z.string().trim().min(2).max(100),
      postal_code: z.string().trim().min(3).max(20),
      notes: z.string().trim().max(500).optional().nullable(),
    })
    .optional(),
  booking_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'booking_date must be YYYY-MM-DD'),
  time_slot: z.string().trim().min(3).max(30),
  notes: z.string().trim().max(1000).optional().nullable(),
});

const cancelBookingSchema = z.object({
  reason: z.string().trim().max(500).optional().nullable(),
});

const BOOKING_SELECT = `
  SELECT b.id, b.customer_id, b.provider_id, b.service_id, b.address_id,
         b.booking_date, b.time_slot, b.status,
         b.total_price::float AS total_price, b.notes, b.cancelled_reason,
         b.accepted_at, b.started_at, b.completed_at, b.cancelled_at,
         b.created_at, b.updated_at,
         s.name AS service_name, s.duration_minutes, s.image_url AS service_image_url,
         c.name AS category_name,
         cu.name AS customer_name, cu.email AS customer_email, cu.phone AS customer_phone,
         pr.name AS provider_name, pr.email AS provider_email, pr.phone AS provider_phone,
         a.label AS address_label, a.street AS address_street, a.city AS address_city,
         a.state AS address_state, a.postal_code AS address_postal_code,
         r.id AS review_id, r.rating AS review_rating, r.comment AS review_comment
  FROM bookings b
  JOIN services s ON s.id = b.service_id
  JOIN categories c ON c.id = s.category_id
  JOIN users cu ON cu.id = b.customer_id
  LEFT JOIN users pr ON pr.id = b.provider_id
  JOIN addresses a ON a.id = b.address_id
  LEFT JOIN reviews r ON r.booking_id = b.id
`;

router.post(
  '/',
  authenticate,
  authorize('CUSTOMER'),
  validate(createBookingSchema),
  async (req, res, next) => {
    try {
      const { service_id, address_id, address, booking_date, time_slot, notes } =
        req.body;

      if (!address_id && !address) {
        throw new AppError(
          'Either address_id or an address object is required.',
          400
        );
      }

      const created = await db.withTransaction(async (client) => {
        const serviceRes = await client.query(
          'SELECT id, price, is_active FROM services WHERE id = $1',
          [service_id]
        );
        if (serviceRes.rows.length === 0) {
          throw new AppError('Service not found.', 404);
        }
        const service = serviceRes.rows[0];
        if (!service.is_active) {
          throw new AppError('Selected service is currently unavailable.', 400);
        }

        let resolvedAddressId = address_id;
        if (resolvedAddressId) {
          const addrRes = await client.query(
            'SELECT id, user_id FROM addresses WHERE id = $1',
            [resolvedAddressId]
          );
          if (addrRes.rows.length === 0) {
            throw new AppError('Address not found.', 404);
          }
          if (addrRes.rows[0].user_id !== req.user.id) {
            throw new AppError('You cannot use another user address.', 403);
          }
        } else {
          const addrInsert = await client.query(
            `INSERT INTO addresses (user_id, label, street, city, state, postal_code, notes)
             VALUES ($1, $2, $3, $4, $5, $6, $7)
             RETURNING id`,
            [
              req.user.id,
              address.label,
              address.street,
              address.city,
              address.state,
              address.postal_code,
              address.notes || null,
            ]
          );
          resolvedAddressId = addrInsert.rows[0].id;
        }

        // Application-level duplicate check
        const dupRes = await client.query(
          `SELECT id FROM bookings
           WHERE customer_id = $1
             AND service_id = $2
             AND booking_date = $3
             AND time_slot = $4
             AND status <> 'CANCELLED'`,
          [req.user.id, service_id, booking_date, time_slot]
        );
        if (dupRes.rows.length > 0) {
          throw new AppError(
            'You already have an active booking for this service at the selected date and time slot.',
            409
          );
        }

        const insertRes = await client.query(
          `INSERT INTO bookings (customer_id, service_id, address_id, booking_date, time_slot, status, total_price, notes)
           VALUES ($1, $2, $3, $4, $5, 'PENDING', $6, $7)
           RETURNING id`,
          [
            req.user.id,
            service_id,
            resolvedAddressId,
            booking_date,
            time_slot,
            service.price,
            notes || null,
          ]
        );

        const fullRes = await client.query(
          `${BOOKING_SELECT} WHERE b.id = $1`,
          [insertRes.rows[0].id]
        );
        return fullRes.rows[0];
      });

      return res.status(201).json({ booking: created });
    } catch (err) {
      return next(err);
    }
  }
);

router.get('/', authenticate, async (req, res, next) => {
  try {
    const { status, scope } = req.query;
    const conditions = [];
    const params = [];

    if (req.user.role === 'CUSTOMER') {
      params.push(req.user.id);
      conditions.push(`b.customer_id = $${params.length}`);
    } else if (req.user.role === 'PROVIDER') {
      if (scope === 'available') {
        conditions.push(`b.status = 'PENDING' AND b.provider_id IS NULL`);
      } else if (scope === 'assigned') {
        params.push(req.user.id);
        conditions.push(`b.provider_id = $${params.length}`);
      } else {
        params.push(req.user.id);
        conditions.push(
          `(b.provider_id = $${params.length} OR (b.status = 'PENDING' AND b.provider_id IS NULL))`
        );
      }
    }

    if (status && String(status).trim() !== '') {
      params.push(String(status).trim().toUpperCase());
      conditions.push(`b.status = $${params.length}`);
    }

    const whereSql =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await db.query(
      `${BOOKING_SELECT} ${whereSql} ORDER BY b.booking_date DESC, b.created_at DESC`,
      params
    );

    return res.status(200).json({ bookings: result.rows });
  } catch (err) {
    return next(err);
  }
});

router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const result = await db.query(`${BOOKING_SELECT} WHERE b.id = $1`, [
      req.params.id,
    ]);
    if (result.rows.length === 0) {
      throw new AppError('Booking not found.', 404);
    }

    const booking = result.rows[0];
    const isOwnerCustomer =
      req.user.role === 'CUSTOMER' && booking.customer_id === req.user.id;
    const isAssignedProvider =
      req.user.role === 'PROVIDER' &&
      (booking.provider_id === req.user.id ||
        (booking.status === 'PENDING' && booking.provider_id === null));
    const isAdmin = req.user.role === 'ADMIN';

    if (!isOwnerCustomer && !isAssignedProvider && !isAdmin) {
      throw new AppError('You do not have permission to view this booking.', 403);
    }

    return res.status(200).json({ booking });
  } catch (err) {
    return next(err);
  }
});

router.patch(
  '/:id/accept',
  authenticate,
  requireApprovedProvider,
  async (req, res, next) => {
    try {
      const updated = await db.withTransaction(async (client) => {
        const existingRes = await client.query(
          `SELECT id, provider_id, booking_date, time_slot, status
           FROM bookings WHERE id = $1`,
          [req.params.id]
        );
        if (existingRes.rows.length === 0) {
          throw new AppError('Booking not found.', 404);
        }

        const booking = existingRes.rows[0];
        if (booking.status !== 'PENDING') {
          throw new AppError(
            `Cannot accept booking with status ${booking.status}. Only PENDING bookings can be accepted.`,
            409
          );
        }

        if (booking.provider_id && booking.provider_id !== req.user.id) {
          throw new AppError(
            'This booking has already been assigned to another provider.',
            409
          );
        }

        // Prevent provider from accepting overlapping bookings
        const overlapRes = await client.query(
          `SELECT id FROM bookings
           WHERE provider_id = $1
             AND booking_date = $2
             AND time_slot = $3
             AND status IN ('ACCEPTED', 'IN_PROGRESS')
             AND id <> $4`,
          [req.user.id, booking.booking_date, booking.time_slot, booking.id]
        );
        if (overlapRes.rows.length > 0) {
          throw new AppError(
            'You already have an accepted or in-progress booking at this date and time slot.',
            409
          );
        }

        await client.query(
          `UPDATE bookings
           SET provider_id = $1,
               status = 'ACCEPTED',
               accepted_at = NOW(),
               updated_at = NOW()
           WHERE id = $2`,
          [req.user.id, booking.id]
        );

        const fullRes = await client.query(
          `${BOOKING_SELECT} WHERE b.id = $1`,
          [booking.id]
        );
        return fullRes.rows[0];
      });

      return res.status(200).json({ booking: updated });
    } catch (err) {
      return next(err);
    }
  }
);

router.patch(
  '/:id/reject',
  authenticate,
  requireApprovedProvider,
  async (req, res, next) => {
    try {
      const existingRes = await db.query(
        'SELECT id, provider_id, status FROM bookings WHERE id = $1',
        [req.params.id]
      );
      if (existingRes.rows.length === 0) {
        throw new AppError('Booking not found.', 404);
      }

      const booking = existingRes.rows[0];
      if (booking.status !== 'PENDING') {
        throw new AppError(
          `Cannot reject booking with status ${booking.status}.`,
          409
        );
      }

      if (booking.provider_id === req.user.id) {
        await db.query(
          `UPDATE bookings SET provider_id = NULL, updated_at = NOW() WHERE id = $1`,
          [booking.id]
        );
      }

      return res.status(200).json({
        message: 'Booking request declined.',
        booking_id: booking.id,
      });
    } catch (err) {
      return next(err);
    }
  }
);

router.patch(
  '/:id/start',
  authenticate,
  requireApprovedProvider,
  async (req, res, next) => {
    try {
      const existingRes = await db.query(
        'SELECT id, provider_id, status FROM bookings WHERE id = $1',
        [req.params.id]
      );
      if (existingRes.rows.length === 0) {
        throw new AppError('Booking not found.', 404);
      }

      const booking = existingRes.rows[0];
      if (booking.provider_id !== req.user.id) {
        throw new AppError(
          'You can only start bookings assigned to you.',
          403
        );
      }
      if (booking.status !== 'ACCEPTED') {
        throw new AppError(
          `Invalid status transition from ${booking.status} to IN_PROGRESS. Booking must be ACCEPTED first.`,
          409
        );
      }

      await db.query(
        `UPDATE bookings
         SET status = 'IN_PROGRESS', started_at = NOW(), updated_at = NOW()
         WHERE id = $1`,
        [booking.id]
      );

      const fullRes = await db.query(`${BOOKING_SELECT} WHERE b.id = $1`, [
        booking.id,
      ]);
      return res.status(200).json({ booking: fullRes.rows[0] });
    } catch (err) {
      return next(err);
    }
  }
);

router.patch(
  '/:id/complete',
  authenticate,
  requireApprovedProvider,
  async (req, res, next) => {
    try {
      const existingRes = await db.query(
        'SELECT id, provider_id, status FROM bookings WHERE id = $1',
        [req.params.id]
      );
      if (existingRes.rows.length === 0) {
        throw new AppError('Booking not found.', 404);
      }

      const booking = existingRes.rows[0];
      if (booking.provider_id !== req.user.id) {
        throw new AppError(
          'You can only complete bookings assigned to you.',
          403
        );
      }
      if (booking.status !== 'IN_PROGRESS') {
        throw new AppError(
          `Invalid status transition from ${booking.status} to COMPLETED. Booking must be IN_PROGRESS first.`,
          409
        );
      }

      await db.query(
        `UPDATE bookings
         SET status = 'COMPLETED', completed_at = NOW(), updated_at = NOW()
         WHERE id = $1`,
        [booking.id]
      );

      const fullRes = await db.query(`${BOOKING_SELECT} WHERE b.id = $1`, [
        booking.id,
      ]);
      return res.status(200).json({ booking: fullRes.rows[0] });
    } catch (err) {
      return next(err);
    }
  }
);

router.patch(
  '/:id/cancel',
  authenticate,
  authorize('CUSTOMER', 'ADMIN'),
  validate(cancelBookingSchema),
  async (req, res, next) => {
    try {
      const existingRes = await db.query(
        'SELECT id, customer_id, status FROM bookings WHERE id = $1',
        [req.params.id]
      );
      if (existingRes.rows.length === 0) {
        throw new AppError('Booking not found.', 404);
      }

      const booking = existingRes.rows[0];

      if (req.user.role === 'CUSTOMER') {
        if (booking.customer_id !== req.user.id) {
          throw new AppError(
            'You can only cancel your own bookings.',
            403
          );
        }
        if (booking.status !== 'PENDING') {
          throw new AppError(
            `Customers can only cancel PENDING bookings. Current status: ${booking.status}.`,
            409
          );
        }
      } else if (req.user.role === 'ADMIN') {
        if (booking.status === 'COMPLETED' || booking.status === 'CANCELLED') {
          throw new AppError(
            `Cannot cancel a booking that is already ${booking.status}.`,
            409
          );
        }
      }

      await db.query(
        `UPDATE bookings
         SET status = 'CANCELLED',
             cancelled_reason = $1,
             cancelled_at = NOW(),
             updated_at = NOW()
         WHERE id = $2`,
        [req.body.reason || 'Cancelled by user', booking.id]
      );

      const fullRes = await db.query(`${BOOKING_SELECT} WHERE b.id = $1`, [
        booking.id,
      ]);
      return res.status(200).json({ booking: fullRes.rows[0] });
    } catch (err) {
      return next(err);
    }
  }
);

module.exports = router;
