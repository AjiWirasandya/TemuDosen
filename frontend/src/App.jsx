import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './auth/AuthContext';
import { homeFor } from './auth/roles';
import LecturerLayout from './components/LecturerLayout';
import ProtectedRoute from './components/ProtectedRoute';
import StudentLayout from './components/StudentLayout';
import Login from './pages/Login';
import Register from './pages/Register';
import Notifications from './pages/Notifications';
import ReservationDetail from './pages/ReservationDetail';
import IncomingRequests from './pages/lecturer/IncomingRequests';
import ManageSlots from './pages/lecturer/ManageSlots';
import LecturerDetail from './pages/student/LecturerDetail';
import LecturerList from './pages/student/LecturerList';
import MyReservations from './pages/student/MyReservations';

function HomeRedirect() {
  const { user } = useAuth();
  return <Navigate to={homeFor(user.role) || '/login'} replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/" element={<ProtectedRoute><HomeRedirect /></ProtectedRoute>} />

          {/* Mahasiswa */}
          <Route
            path="/student"
            element={
              <ProtectedRoute allowedRoles={['student']}>
                <StudentLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<LecturerList />} />
            <Route path="lecturers/:id" element={<LecturerDetail />} />
            <Route path="reservations" element={<MyReservations />} />
            <Route path="reservations/:id" element={<ReservationDetail />} />
            <Route path="notifications" element={<Notifications />} />
          </Route>

          {/* Dosen */}
          <Route
            path="/lecturer"
            element={
              <ProtectedRoute allowedRoles={['lecturer']}>
                <LecturerLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<IncomingRequests />} />
            <Route path="slots" element={<ManageSlots />} />
            <Route path="reservations/:id" element={<ReservationDetail />} />
            <Route path="notifications" element={<Notifications />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
