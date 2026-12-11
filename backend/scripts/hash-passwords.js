// Mengubah password plaintext di kolom "passwordHash" menjadi hash bcrypt.
// Baris yang sudah berupa hash bcrypt ($2a$/$2b$/$2y$) dilewati.
// Setelah dijalankan, login memakai password lama (yang tadinya plaintext).
require('dotenv').config({ quiet: true });
const bcrypt = require('bcryptjs');
const { pool } = require('../src/db');

(async () => {
  const { rows } = await pool.query(`SELECT id, email, "passwordHash" FROM "User"`);
  let updated = 0;
  for (const u of rows) {
    if (/^\$2[aby]\$/.test(u.passwordHash)) continue;
    const hash = await bcrypt.hash(u.passwordHash, 10);
    await pool.query(`UPDATE "User" SET "passwordHash" = $1, "updatedAt" = NOW() WHERE id = $2`, [hash, u.id]);
    console.log(`di-hash: ${u.email}`);
    updated++;
  }
  console.log(`Selesai. ${updated} dari ${rows.length} akun di-hash.`);
  await pool.end();
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
