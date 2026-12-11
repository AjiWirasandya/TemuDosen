const { Pool, types } = require('pg');

// Kolom "timestamp without time zone" dikembalikan apa adanya (string),
// supaya tanggal tidak bergeser karena konversi zona waktu di JavaScript.
types.setTypeParser(1114, (value) => value);

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

// Jalankan fn di dalam satu transaksi. Jika fn melempar error, semua dibatalkan.
async function withTransaction(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

module.exports = { pool, withTransaction };
