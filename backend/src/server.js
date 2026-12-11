require('dotenv').config({ quiet: true });

const express = require('express');
const cors = require('cors');
const { pool } = require('./db');
const { notFound, errorHandler } = require('./errors');

if (!process.env.DATABASE_URL || !process.env.JWT_SECRET) {
  console.error('DATABASE_URL dan JWT_SECRET wajib diisi di file .env');
  process.exit(1);
}

const app = express();
app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:5173' }));
app.use(express.json());

app.get('/api/health', async (req, res) => {
  await pool.query('SELECT 1');
  res.json({ data: { status: 'ok', database: 'connected' } });
});

app.use('/api/auth', require('./routes/auth'));
app.use('/api/lecturers', require('./routes/lecturers'));
app.use('/api/availabilities', require('./routes/availabilities'));
app.use('/api/reservations', require('./routes/reservations'));
app.use('/api/notifications', require('./routes/notifications'));

app.use(notFound);
app.use(errorHandler);

const port = Number(process.env.PORT) || 5000;
app.listen(port, () => console.log(`API berjalan di http://localhost:${port}`));
