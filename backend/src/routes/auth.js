const express = require('express');
const bcrypt = require('bcryptjs');
const { pool, withTransaction } = require('../db');
const { HttpError } = require('../errors');
const { signToken, authenticate } = require('../auth');

const router = express.Router();

function requireFields(body, fields) {
  const missing = fields.filter((f) => body[f] === undefined || body[f] === null || String(body[f]).trim() === '');
  if (missing.length) throw new HttpError(400, `Field wajib diisi: ${missing.join(', ')}`);
}

// POST /api/auth/register — hanya untuk mahasiswa. Akun dosen dibuat langsung di database.
router.post('/register', async (req, res) => {
  const body = req.body || {};
  requireFields(body, ['name', 'email', 'password', 'studentNumber', 'department', 'studyProgram', 'academicYear']);

  const email = String(body.email).trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'Format email tidak valid');
  if (String(body.password).length < 6) throw new HttpError(400, 'Password minimal 6 karakter');
  const academicYear = Number(body.academicYear);
  if (!Number.isInteger(academicYear)) throw new HttpError(400, 'academicYear harus berupa angka tahun');

  const passwordHash = await bcrypt.hash(String(body.password), 10);

  const user = await withTransaction(async (client) => {
    const { rows } = await client.query(
      `INSERT INTO "User" (email, "passwordHash", name, role, "updatedAt")
       VALUES ($1, $2, $3, 'student', NOW())
       RETURNING id, email, name, role`,
      [email, passwordHash, String(body.name).trim()]
    );
    await client.query(
      `INSERT INTO "Student" ("userId", "studentNumber", department, "studyProgram", "academicYear")
       VALUES ($1, $2, $3, $4, $5)`,
      [rows[0].id, String(body.studentNumber).trim(), body.department, body.studyProgram, academicYear]
    );
    return rows[0];
  }).catch((err) => {
    if (err.code === '23505') throw new HttpError(409, 'Email atau NIM sudah terdaftar');
    throw err;
  });

  res.status(201).json({ data: { token: signToken(user), user } });
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const body = req.body || {};
  requireFields(body, ['email', 'password']);

  const { rows } = await pool.query(
    `SELECT id, email, name, role, status, "passwordHash" FROM "User" WHERE email = $1`,
    [String(body.email).trim().toLowerCase()]
  );
  const user = rows[0];
  // Pesan sama untuk email salah dan password salah, supaya email terdaftar tidak bisa ditebak.
  const ok = user && (await bcrypt.compare(String(body.password), user.passwordHash));
  if (!ok) throw new HttpError(401, 'Email atau password salah');
  if (user.status !== 'active') throw new HttpError(403, 'Akun tidak aktif');

  const { passwordHash, status, ...safeUser } = user;
  res.json({ data: { token: signToken(user), user: safeUser } });
});

// GET /api/auth/me
router.get('/me', authenticate, async (req, res) => {
  res.json({ data: req.user });
});

module.exports = router;
