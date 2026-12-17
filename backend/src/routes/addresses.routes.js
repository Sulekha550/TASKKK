const express = require('express');
const { z } = require('zod');
const db = require('../db/pool');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { AppError } = require('../middleware/errorHandler');

const router = express.Router();

const addressSchema = z.object({
  label: z.string().trim().min(1).max(60).default('Home'),
  street: z.string().trim().min(3).max(255),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(100),
  postal_code: z.string().trim().min(3).max(20),
  notes: z.string().trim().max(500).optional().nullable(),
  is_default: z.boolean().optional(),
});

router.get('/', authenticate, async (req, res, next) => {
  try {
    const result = await db.query(
      `SELECT * FROM addresses WHERE user_id = $1 ORDER BY is_default DESC, created_at DESC`,
      [req.user.id]
    );
    return res.status(200).json({ addresses: result.rows });
  } catch (err) {
    return next(err);
  }
});

router.post(
  '/',
  authenticate,
  validate(addressSchema),
  async (req, res, next) => {
    try {
      const { label, street, city, state, postal_code, notes, is_default } =
        req.body;

      if (is_default) {
        await db.query(
          'UPDATE addresses SET is_default = FALSE WHERE user_id = $1',
          [req.user.id]
        );
      }

      const result = await db.query(
        `INSERT INTO addresses (user_id, label, street, city, state, postal_code, notes, is_default)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING *`,
        [
          req.user.id,
          label,
          street,
          city,
          state,
          postal_code,
          notes || null,
          Boolean(is_default),
        ]
      );

      return res.status(201).json({ address: result.rows[0] });
    } catch (err) {
      return next(err);
    }
  }
);

router.delete('/:id', authenticate, async (req, res, next) => {
  try {
    const result = await db.query(
      'DELETE FROM addresses WHERE id = $1 AND user_id = $2 RETURNING id',
      [req.params.id, req.user.id]
    );
    if (result.rows.length === 0) {
      throw new AppError('Address not found.', 404);
    }
    return res.status(200).json({ message: 'Address deleted.' });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
