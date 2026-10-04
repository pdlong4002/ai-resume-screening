import { Routes, Route, Navigate } from 'react-router-dom';
import {
  LoginPage,
  RegisterPage,
  MyResumePage,
  NewMatchPage,
  MatchResultPage,
  MatchHistoryPage,
  ScreeningsPage,
  NewScreeningPage,
  ScreeningDetailPage,
} from '../pages';
import { ProtectedRoute } from './ProtectedRoute';
import { RoleRoute } from './RoleRoute';
import { MainLayout } from '../layouts/MainLayout';

export const AppRoutes: React.FC = () => {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Protected Routes (Authentication Required) */}
      <Route element={<ProtectedRoute />}>
        <Route element={<MainLayout />}>
          <Route path="/" element={<Navigate to="/my-resume" replace />} />
          <Route path="/my-resume" element={<MyResumePage />} />
          <Route path="/new-match" element={<NewMatchPage />} />
          <Route path="/matches/:id" element={<MatchResultPage />} />
          <Route path="/history" element={<MatchHistoryPage />} />

          {/* Recruiter / Admin Only Routes */}
          <Route element={<RoleRoute allowedRoles={['RECRUITER', 'ADMIN']} />}>
            <Route path="/screenings" element={<ScreeningsPage />} />
            <Route path="/screenings/new" element={<NewScreeningPage />} />
            <Route path="/screenings/:id" element={<ScreeningDetailPage />} />
          </Route>
        </Route>
      </Route>

      {/* Fallback 404 Route */}
      <Route path="*" element={<Navigate to="/my-resume" replace />} />
    </Routes>
  );
};

export default AppRoutes;
