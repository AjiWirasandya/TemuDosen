const jwt = require('jsonwebtoken');
const { pool } = require('./db');
const { HttpError } = require('./errors');

function signToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1d' });
}

// Memastikan request membawa token valid, lalu memuat user dari database.
// Identitas SELALU diambil dari token, tidak pernah dari body request.
async function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) throw new HttpError(401, 'Token tidak ada');

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw new HttpError(401, 'Token tidak valid atau kedaluwarsa');
  }

  const { rows } = await pool.query(
    `SELECT u.id, u.email, u.name, u.role, u.status,
            s.id AS "studentId", l.id AS "lecturerId"
       FROM "User" u
       LEFT JOIN "Student" s ON s."userId" = u.id
       LEFT JOIN "Lecturer" l ON l."userId" = u.id
      WHERE u.id = $1`,
    [payload.sub]
  );
  const user = rows[0];
  if (!user || user.status !== 'active') throw new HttpError(401, 'Akun tidak aktif atau tidak ditemukan');

  req.user = user;
  next();
}

// Contoh: authorize('lecturer') atau authorize('student', 'lecturer')
function authorize(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) throw new HttpError(403, 'Anda tidak punya akses ke fitur ini');
    next();
  };
}

module.exports = { signToken, authenticate, authorize };
