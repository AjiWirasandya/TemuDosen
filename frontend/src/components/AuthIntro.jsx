// Panel kiri halaman Masuk dan Daftar: satu pagi jadwal seorang dosen,
// dengan blok konsultasi yang dipilih mahasiswa (stabilo) meluncur ke tempatnya.
const START = 8 * 60; // 08.00
const END = 12 * 60; // 12.00
const top = (h, m) => `${((h * 60 + m - START) / (END - START)) * 100}%`;
const height = (minutes) => `${(minutes / (END - START)) * 100}%`;

export default function AuthIntro() {
  return (
    <div className="login-intro">
      <div className="shell-brand">
        <span className="brand-mark" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        Temu Dosen
      </div>

      <div className="intro-body">
        <div className="intro-copy">
          <h1>Ajukan jadwal konsultasi dengan dosen.</h1>
          <p>
            Dosen membuka rentang waktu konsultasi. Mahasiswa memilih jam mulai dan durasi di dalamnya,
            lalu statusnya bisa dipantau sampai konsultasi selesai.
          </p>
        </div>

        <figure className="day-sheet" aria-hidden="true">
          <figcaption>
            <strong>Senin, 14 Desember</strong>
            <span>Dr. Andi Pratama</span>
          </figcaption>
          <div className="day-grid">
            {[8, 9, 10, 11].map((h) => (
              <span key={h} className="day-hour" style={{ top: top(h, 0) }}>
                {String(h).padStart(2, '0')}.00
              </span>
            ))}
            <div className="day-lane">
              <span className="day-open" style={{ top: top(8, 30), height: height(180) }} />
              <span className="day-block is-taken" style={{ top: top(8, 50), height: height(30) }}>
                Terisi
              </span>
              <span className="day-block is-taken" style={{ top: top(10, 30), height: height(45) }}>
                Terisi
              </span>
              <span className="day-block is-mine" style={{ top: top(9, 40), height: height(30) }}>
                <b>09.40–10.10</b> Konsultasimu
              </span>
            </div>
          </div>
        </figure>
      </div>

      <small className="intro-foot">Layanan Aplikasi dan Internet</small>
    </div>
  );
}
