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
  JobOpeningsPage,
  TalentPoolPage,
  ExploreJobsPage,
  SettingsPage,
} from '../pages';
import { ProtectedRoute } from './ProtectedRoute';
import { RoleRoute } from './RoleRoute';
import { MainLayout } from '../layouts/MainLayout';
import { useAuthStore } from '../store';

export const AppRoutes: React.FC = () => {
  const { user } = useAuthStore();
  const isRecruiter = user?.role === 'RECRUITER' || user?.role === 'ADMIN';

  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Protected Routes (Authentication Required) */}
      <Route element={<ProtectedRoute />}>
        <Route element={<MainLayout />}>
          <Route path="/" element={<Navigate to={isRecruiter ? '/screenings' : '/my-resume'} replace />} />
          <Route path="/my-resume" element={<MyResumePage />} />
          <Route path="/explore-jobs" element={<ExploreJobsPage />} />
          <Route path="/new-match" element={<NewMatchPage />} />
          <Route path="/matches/:id" element={<MatchResultPage />} />
          <Route path="/history" element={<MatchHistoryPage />} />
          <Route path="/settings" element={<SettingsPage />} />

          {/* Recruiter / Admin Only Routes */}
          <Route element={<RoleRoute allowedRoles={['RECRUITER', 'ADMIN']} />}>
            <Route path="/screenings" element={<ScreeningsPage />} />
            <Route path="/screenings/new" element={<NewScreeningPage />} />
            <Route path="/screenings/:id" element={<ScreeningDetailPage />} />
            <Route path="/talent-pool" element={<TalentPoolPage />} />
            <Route path="/jobs" element={<JobOpeningsPage />} />
          </Route>
        </Route>
      </Route>

      {/* Fallback 404 Route */}
      <Route path="*" element={<Navigate to="/my-resume" replace />} />
    </Routes>
  );
};

export default AppRoutes;
