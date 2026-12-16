// Satu-satunya tempat untuk request ke backend (lihat Panduan Frontend bagian 3, 4, dan 11).

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const TOKEN_KEY = 'token';
const USER_KEY = 'user';

// ---------- Penyimpanan sesi (localStorage) ----------

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY));
  } catch {
    return null;
  }
}

export function saveUser(user) {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function saveSession(token, user) {
  localStorage.setItem(TOKEN_KEY, token);
  saveUser(user);
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

// ---------- Pembungkus request ----------

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

/**
 * api('/lecturers')
 * api('/auth/login', { method: 'POST', body: { email, password }, public: true })
 *
 * - Menambah base URL, Content-Type, dan header Authorization otomatis.
 * - `body` boleh berupa objek; otomatis di-JSON.stringify.
 * - Sukses  -> mengembalikan isi `data` dari respons ({ data: ... }).
 * - Gagal   -> melempar ApiError dengan `message` dari { error: { message } } dan `status` HTTP.
 * - 401     -> sesi dihapus dan diarahkan ke /login.
 * - `public: true` untuk endpoint tanpa token (login/register): token tidak dikirim dan
 *   401 tidak memicu redirect, supaya pesan "Email atau password salah" tetap tampil.
 */
export async function api(path, options = {}) {
  const { public: isPublic = false, body, headers: extraHeaders, ...rest } = options;

  const headers = { 'Content-Type': 'application/json', ...extraHeaders };
  const token = getToken();
  if (token && !isPublic) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      ...rest,
      headers,
      body: body === undefined || typeof body === 'string' ? body : JSON.stringify(body),
    });
  } catch {
    throw new ApiError('Tidak dapat terhubung ke server. Pastikan backend sedang berjalan.', 0);
  }

  let json = null;
  try {
    json = await res.json();
  } catch {
    // respons bukan JSON; ditangani di bawah
  }

  if (res.status === 401 && !isPublic) {
    clearSession();
    if (window.location.pathname !== '/login') window.location.assign('/login');
  }

  if (!res.ok) {
    throw new ApiError(json?.error?.message || 'Terjadi kesalahan pada server.', res.status);
  }

  return json?.data;
}

// ---------- Auth (Panduan bagian 4) ----------

// POST /auth/login -> { token, user: { id, email, name, role } }
export function login(email, password) {
  return api('/auth/login', { method: 'POST', body: { email, password }, public: true });
}

// POST /auth/register -> { token, user: { id, email, name, role } } (sama dengan login)
// Mahasiswa: { role: "student", name, email, password, studentNumber, faculty, studyProgram, academicYear }
// Dosen:     { role: "lecturer", name, email, password, lecturerNumber, faculty, studyProgram,
//              academicTitle, bio?, registrationCode }
export function register(payload) {
  return api('/auth/register', { method: 'POST', body: payload, public: true });
}

// GET /auth/me -> { id, email, name, role, status, studentId, lecturerId }
export function getMe() {
  return api('/auth/me');
}

// ---------- Dosen dan slot (Panduan bagian 5) ----------

// GET /lecturers?search= -> [ { id, userId, name, email, lecturerNumber, faculty, studyProgram, academicTitle, bio } ]
// search dicocokkan ke nama, fakultas, atau program studi.
export function getLecturers(search = '') {
  return api(search ? `/lecturers?search=${encodeURIComponent(search)}` : '/lecturers');
}

// GET /lecturers/:id -> satu objek dosen
export function getLecturer(id) {
  return api(`/lecturers/${id}`);
}

// GET /lecturers/:id/availabilities -> [ { id, lecturerId, date, startTime, endTime, status, booked: [...], free: [...] } ]
// Hanya slot mendatang yang masih punya waktu kosong.
export function getLecturerAvailabilities(id) {
  return api(`/lecturers/${id}/availabilities`);
}

// ---------- Reservasi (Panduan bagian 6) ----------

// POST /reservations -> objek reservasi (status "pending")
// payload: { availabilityId, startTime: "HH:MM", durationMinutes: number, purpose, meetingType: "offline" | "online", notes? }
export function createReservation(payload) {
  return api('/reservations', { method: 'POST', body: payload });
}

// GET /reservations/me?status= -> [ objek reservasi ]
export function getMyReservations(status = '') {
  return api(status ? `/reservations/me?status=${encodeURIComponent(status)}` : '/reservations/me');
}

// PATCH /reservations/:id/status -> objek reservasi terbaru (+ earlyFinish jika dosen selesai lebih awal)
export function updateReservationStatus(id, status, note) {
  return api(`/reservations/${id}/status`, {
    method: 'PATCH',
    body: note ? { status, note } : { status },
  });
}

// ---------- Slot milik dosen (Panduan bagian 5; khusus role lecturer) ----------

// GET /availabilities/me -> semua slot dosen yang login (open, closed), dengan booked dan free
export function getMyAvailabilities() {
  return api('/availabilities/me');
}

// POST /availabilities -> satu objek slot. payload: { date: "YYYY-MM-DD", startTime: "HH:MM", endTime: "HH:MM" }
export function createAvailability(payload) {
  return api('/availabilities', { method: 'POST', body: payload });
}

// DELETE /availabilities/:id -> menutup slot (status "closed"), bukan hapus permanen
export function closeAvailability(id) {
  return api(`/availabilities/${id}`, { method: 'DELETE' });
}

// GET /reservations/:id -> objek reservasi + logs: [ { fromStatus, toStatus, note, createdAt, changedBy } ]
export function getReservation(id) {
  return api(`/reservations/${id}`);
}

// ---------- Notifikasi (Panduan bagian 8) ----------

// GET /notifications/me -> [ { id, message, isRead, createdAt } ] (maks. 50, terbaru dulu)
export function getNotifications() {
  return api('/notifications/me');
}

// PATCH /notifications/:id/read -> objek notifikasi dengan isRead: true
export function markNotificationRead(id) {
  return api(`/notifications/${id}/read`, { method: 'PATCH' });
}
