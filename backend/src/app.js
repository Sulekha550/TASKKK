const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const env = require('./config/env');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const authRoutes = require('./routes/auth.routes');
const categoriesRoutes = require('./routes/categories.routes');
const servicesRoutes = require('./routes/services.routes');
const addressesRoutes = require('./routes/addresses.routes');
const bookingsRoutes = require('./routes/bookings.routes');
const reviewsRoutes = require('./routes/reviews.routes');
const providerRoutes = require('./routes/provider.routes');
const adminRoutes = require('./routes/admin.routes');

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: env.CORS_ORIGIN === '*' ? true : env.CORS_ORIGIN.split(','),
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
if (env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

app.get('/', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'HomeEase API',
    endpoints: ['/health', '/api/services', '/api/categories', '/api/bookings'],
  });
});

app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok', service: 'homeease-backend' });
});

const apiRouter = express.Router();
apiRouter.use('/auth', authRoutes);
apiRouter.use('/categories', categoriesRoutes);
apiRouter.use('/services', servicesRoutes);
apiRouter.use('/addresses', addressesRoutes);
apiRouter.use('/bookings', bookingsRoutes);
apiRouter.use('/reviews', reviewsRoutes);
apiRouter.use('/provider', providerRoutes);
apiRouter.use('/admin', adminRoutes);

// Mount under both /api and / so both /api/services and /services work cleanly
app.use('/api', apiRouter);
app.use('/', apiRouter);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
