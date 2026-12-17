const { Pool } = require('pg');
const env = require('../config/env');

let activePool = null;

function getPool() {
  if (!activePool) {
    activePool = new Pool({
      connectionString: env.DATABASE_URL,
    });
  }
  return activePool;
}

function setPool(customPool) {
  activePool = customPool;
}

async function query(text, params = []) {
  return getPool().query(text, params);
}

async function withTransaction(callback) {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

module.exports = {
  getPool,
  setPool,
  query,
  withTransaction,
};
