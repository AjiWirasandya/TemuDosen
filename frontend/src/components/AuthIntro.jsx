// Panel kiri halaman Masuk dan Daftar.
export default function AuthIntro() {
  return (
    <div className="login-intro">
      <p className="brand">Temu Dosen</p>
      <div>
        <h1>Pesan jadwal konsultasi dengan dosen.</h1>
        <p>Dosen membuka rentang waktu konsultasi. Mahasiswa memilih jam mulai dan durasi di dalamnya, lalu statusnya bisa dipantau sampai konsultasi selesai.</p>
        <div className="login-slots" aria-hidden="true">
          <span>09.00</span>
          <span className="taken">09.20</span>
          <span className="picked">09.40</span>
          <span>10.00</span>
          <span>10.20</span>
        </div>
      </div>
      <small>Layanan Aplikasi dan Internet</small>
    </div>
  );
}
