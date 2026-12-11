import { Navigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { homeFor } from '../auth/roles';

// <ProtectedRoute allowedRoles={['student']}>...</ProtectedRoute>
// - belum login            -> /login
// - role tidak diizinkan   -> dikembalikan ke halaman awal rolenya sendiri
export default function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading } = useAuth();

  if (loading) return <p>Memuat...</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={homeFor(user.role) || '/login'} replace />;
  }
  return children;
}
