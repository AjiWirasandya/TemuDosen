class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function parseId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, 'ID tidak valid');
  return id;
}

function notFound(req, res) {
  res.status(404).json({ error: { message: `Route ${req.method} ${req.originalUrl} tidak ditemukan` } });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: { message: err.message } });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { message: 'Body JSON tidak valid' } });
  }
  // Unique index aktif (lihat sql/001_active_reservation_index.sql) menolak booking ganda.
  if (err.code === '23505') {
    return res.status(409).json({ error: { message: 'Data bentrok dengan data yang sudah ada' } });
  }
  // Exclusion constraint (lihat sql/002_flexible_duration.sql): waktu reservasi bertabrakan.
  if (err.code === '23P01') {
    return res.status(409).json({ error: { message: 'Waktu yang dipilih sudah dibooking mahasiswa lain' } });
  }
  // Nilai enum tidak valid, format waktu salah, dsb.
  if (err.code === '22P02' || err.code === '22007' || err.code === '22008') {
    return res.status(400).json({ error: { message: 'Format data tidak valid' } });
  }
  console.error(err);
  res.status(500).json({ error: { message: 'Terjadi kesalahan pada server' } });
}

module.exports = { HttpError, parseId, notFound, errorHandler };
