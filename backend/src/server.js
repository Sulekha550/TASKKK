const app = require('./app');
const env = require('./config/env');
const db = require('./db/pool');

const server = app.listen(env.PORT, () => {
  console.log(`HomeEase API server running on http://localhost:${env.PORT}`);
});

async function shutdown() {
  server.close(async () => {
    try {
      await db.getPool().end();
    } catch {
      // ignore pool close errors on shutdown
    }
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
