class AppError extends Error {
  constructor(message, statusCode = 500, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true;
  }
}

function notFoundHandler(req, res) {
  res.status(404).json({
    error: 'NotFound',
    message: `Route ${req.method} ${req.originalUrl} not found`,
  });
}

function errorHandler(err, req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: err.name || 'Error',
      message: err.message,
      ...(err.details ? { details: err.details } : {}),
    });
  }

  // PostgreSQL unique violation
  if (err.code === '23505') {
    return res.status(409).json({
      error: 'Conflict',
      message: 'A conflicting record already exists.',
      detail: err.detail || undefined,
    });
  }

  // PostgreSQL foreign key / check constraint violation
  if (err.code === '23503' || err.code === '23514' || err.code === '22P02') {
    return res.status(400).json({
      error: 'BadRequest',
      message: 'Invalid reference or input value.',
      detail: err.detail || undefined,
    });
  }

  console.error('Unhandled error:', err);

  return res.status(500).json({
    error: 'InternalServerError',
    message: 'An unexpected error occurred.',
  });
}

module.exports = {
  AppError,
  notFoundHandler,
  errorHandler,
};
