const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { pool, withTransaction } = require('../db');
const { HttpError } = require('../errors');
const { signToken, authenticate } = require('../auth');

const router = express.Router();

function requireFields(body, fields) {
  const missing = fields.filter((f) => body[f] === undefined || body[f] === null || String(body[f]).trim() === '');
  if (missing.length) throw new HttpError(400, `Field wajib diisi: ${missing.join(', ')}`);
}

// Nilai teks yang dirapikan; string kosong dianggap tidak diisi.
const text = (v) => (v === undefined || v === null ? '' : String(v).trim());

// Kode pendaftaran dosen dibandingkan dengan waktu konstan (tidak bisa ditebak lewat lama respons).
function isValidLecturerCode(code) {
  const expected = process.env.LECTURER_REGISTRATION_CODE || '';
  if (!expected) return false;
  const a = crypto.createHash('sha256').update(String(code || '')).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

// POST /api/auth/register
// Mahasiswa: { role: "student", name, email, password, studentNumber, department, studyProgram, academicYear }
// Dosen:     { role: "lecturer", name, email, password, lecturerNumber, department, studyProgram,
//              academicTitle, bio?, registrationCode }
// Tanpa "role" dianggap mahasiswa.
router.post('/register', async (req, res) => {
  const body = req.body || {};
  const role = body.role || 'student';
  if (!['student', 'lecturer'].includes(role)) throw new HttpError(400, 'role harus "student" atau "lecturer"');

  const common = ['name', 'email', 'password', 'department', 'studyProgram'];
  requireFields(
    body,
    role === 'student'
      ? [...common, 'studentNumber', 'academicYear']
      : [...common, 'lecturerNumber', 'academicTitle', 'registrationCode']
  );

  const email = text(body.email).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'Format email tidak valid');
  if (String(body.password).length < 6) throw new HttpError(400, 'Password minimal 6 karakter');
  if (text(body.name).length < 3) throw new HttpError(400, 'Nama minimal 3 karakter');

  let academicYear = null;
  if (role === 'student') {
    academicYear = Number(body.academicYear);
    const thisYear = new Date().getFullYear();
    if (!Number.isInteger(academicYear) || academicYear < 1990 || academicYear > thisYear) {
      throw new HttpError(400, `Angkatan harus tahun antara 1990 dan ${thisYear}`);
    }
  } else if (!isValidLecturerCode(body.registrationCode)) {
    throw new HttpError(403, 'Kode pendaftaran dosen salah');
  }

  const passwordHash = await bcrypt.hash(String(body.password), 10);

  const user = await withTransaction(async (client) => {
    const { rows } = await client.query(
      `INSERT INTO "User" (email, "passwordHash", name, role, "updatedAt")
       VALUES ($1, $2, $3, $4, NOW())
       RETURNING id, email, name, role`,
      [email, passwordHash, text(body.name), role]
    );
    if (role === 'student') {
      await client.query(
        `INSERT INTO "Student" ("userId", "studentNumber", department, "studyProgram", "academicYear")
         VALUES ($1, $2, $3, $4, $5)`,
        [rows[0].id, text(body.studentNumber), text(body.department), text(body.studyProgram), academicYear]
      );
    } else {
      await client.query(
        `INSERT INTO "Lecturer" ("userId", "lecturerNumber", department, "studyProgram", "academicTitle", bio)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          rows[0].id,
          text(body.lecturerNumber),
          text(body.department),
          text(body.studyProgram),
          text(body.academicTitle),
          text(body.bio) || null,
        ]
      );
    }
    return rows[0];
  }).catch((err) => {
    if (err.code === '23505') {
      throw new HttpError(409, role === 'student' ? 'Email atau NIM sudah terdaftar' : 'Email atau NIP/NIDN sudah terdaftar');
    }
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
