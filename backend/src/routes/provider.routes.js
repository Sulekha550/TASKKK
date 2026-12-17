const express = require('express');
const db = require('../db/pool');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.get(
  '/stats',
  authenticate,
  authorize('PROVIDER'),
  async (req, res, next) => {
    try {
      const [countsRes, availableRes, ratingRes] = await Promise.all([
        db.query(
          `SELECT
             COALESCE(SUM(CASE WHEN status = 'ACCEPTED' THEN 1 ELSE 0 END), 0)::int AS accepted_jobs,
             COALESCE(SUM(CASE WHEN status = 'IN_PROGRESS' THEN 1 ELSE 0 END), 0)::int AS in_progress_jobs,
             COALESCE(SUM(CASE WHEN status = 'COMPLETED' THEN 1 ELSE 0 END), 0)::int AS completed_jobs,
             COALESCE(SUM(CASE WHEN status = 'COMPLETED' THEN total_price ELSE 0 END), 0)::float AS informational_earnings
           FROM bookings
           WHERE provider_id = $1`,
          [req.user.id]
        ),
        db.query(
          `SELECT COUNT(*)::int AS available_requests
           FROM bookings
           WHERE status = 'PENDING' AND provider_id IS NULL`
        ),
        db.query(
          `SELECT COALESCE(ROUND(AVG(rating) * 10) / 10, 0)::float AS average_rating,
                  COUNT(*)::int AS total_reviews
           FROM reviews
           WHERE provider_id = $1`,
          [req.user.id]
        ),
      ]);

      return res.status(200).json({
        stats: {
          ...countsRes.rows[0],
          ...availableRes.rows[0],
          ...ratingRes.rows[0],
          provider_status: req.user.provider_status,
        },
      });
    } catch (err) {
      return next(err);
    }
  }
);

module.exports = router;
