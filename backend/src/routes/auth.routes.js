const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { z } = require('zod');
const db = require('../db/pool');
const env = require('../config/env');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { AppError } = require('../middleware/errorHandler');

const router = express.Router();

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100),
  phone: z.string().trim().min(7).max(30).optional().nullable(),
  role: z.enum(['CUSTOMER', 'PROVIDER']).default('CUSTOMER'),
  specialty: z.string().trim().max(120).optional().nullable(),
});

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      role: user.role,
      email: user.email,
    },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN }
  );
}

router.post('/register', validate(registerSchema), async (req, res, next) => {
  try {
    const { name, email, password, phone, role, specialty } = req.body;

    const existing = await db.query('SELECT id FROM users WHERE email = $1', [
      email,
    ]);
    if (existing.rows.length > 0) {
      throw new AppError('An account with this email already exists.', 409);
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const providerStatus = role === 'PROVIDER' ? 'PENDING' : null;

    const result = await db.query(
      `INSERT INTO users (name, email, password_hash, phone, role, provider_status, specialty)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, name, email, phone, role, provider_status, specialty, is_active, created_at`,
      [
        name,
        email,
        passwordHash,
        phone || null,
        role,
        providerStatus,
        role === 'PROVIDER' ? specialty || 'General Home Services' : null,
      ]
    );

    const user = result.rows[0];
    const token = signToken(user);

    return res.status(201).json({ user, token });
  } catch (err) {
    return next(err);
  }
});

router.post('/login', validate(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const result = await db.query(
      `SELECT id, name, email, password_hash, phone, role, provider_status, specialty, is_active, created_at
       FROM users
       WHERE email = $1`,
      [email]
    );

    const userRow = result.rows[0];
    if (!userRow) {
      throw new AppError('Invalid email or password.', 401);
    }

    if (!userRow.is_active) {
      throw new AppError('Account is deactivated. Please contact support.', 403);
    }

    const isMatch = await bcrypt.compare(password, userRow.password_hash);
    if (!isMatch) {
      throw new AppError('Invalid email or password.', 401);
    }

    const { password_hash: _removed, ...user } = userRow;
    const token = signToken(user);

    return res.status(200).json({ user, token });
  } catch (err) {
    return next(err);
  }
});

router.get('/me', authenticate, (req, res) => {
  return res.status(200).json({ user: req.user });
});

module.exports = router;
