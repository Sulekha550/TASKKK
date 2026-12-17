const jwt = require('jsonwebtoken');
const env = require('../config/env');
const db = require('../db/pool');
const { AppError } = require('./errorHandler');

async function authenticate(req, _res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('Authentication token is required.', 401);
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new AppError('Authentication token is required.', 401);
    }

    let payload;
    try {
      payload = jwt.verify(token, env.JWT_SECRET);
    } catch {
      throw new AppError('Invalid or expired authentication token.', 401);
    }

    const result = await db.query(
      `SELECT id, name, email, phone, role, provider_status, specialty, is_active, created_at
       FROM users
       WHERE id = $1`,
      [payload.sub]
    );

    const user = result.rows[0];
    if (!user || !user.is_active) {
      throw new AppError('Account not found or deactivated.', 401);
    }

    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
}

function authorize(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          `Access denied. Required role: ${allowedRoles.join(' or ')}.`,
          403
        )
      );
    }
    return next();
  };
}

function requireApprovedProvider(req, _res, next) {
  if (!req.user || req.user.role !== 'PROVIDER') {
    return next(new AppError('Provider role required.', 403));
  }
  if (req.user.provider_status !== 'APPROVED') {
    return next(
      new AppError(
        `Provider account is ${req.user.provider_status || 'PENDING'} and cannot perform this action.`,
        403
      )
    );
  }
  return next();
}

module.exports = {
  authenticate,
  authorize,
  requireApprovedProvider,
};
