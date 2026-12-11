// Panel kiri halaman Masuk dan Daftar.
export default function AuthIntro() {
  return (
    <div className="login-intro">
      <p className="brand">Temu Dosen</p>
      <div>
        <h1>Pesan jadwal konsultasi dengan dosen.</h1>
        <p>Dosen membuka slot jadwal, mahasiswa memilih salah satu, lalu statusnya bisa dipantau sampai konsultasi selesai.</p>
        <div className="login-slots" aria-hidden="true">
          <span>Senin 09.00</span>
          <span className="picked">Senin 10.00</span>
          <span>Rabu 13.00</span>
          <span>Kamis 15.30</span>
        </div>
      </div>
      <small>Layanan Aplikasi dan Internet</small>
    </div>
  );
}
