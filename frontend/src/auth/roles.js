// Halaman awal tiap role setelah login. Sesuaikan path jika struktur route-mu berbeda.
export const HOME_BY_ROLE = {
  student: '/student',
  lecturer: '/lecturer',
};

export function homeFor(role) {
  return HOME_BY_ROLE[role] || null;
}
