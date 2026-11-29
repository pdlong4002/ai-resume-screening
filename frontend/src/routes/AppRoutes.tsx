import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';
import { RoleRoute } from './RoleRoute';
import { MainLayout } from '../layouts/MainLayout';
import { PageFallback } from '../common';

// Lazy load từng page (P6): mỗi page là một chunk riêng, chỉ tải khi vào route đó.
// Import trực tiếp file page (không qua barrel '../pages') để bundler tách chunk được.
const LoginPage = lazy(() => import('../pages/LoginPage').then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('../pages/RegisterPage').then((m) => ({ default: m.RegisterPage })));
const ForgotPasswordPage = lazy(() => import('../pages/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage })));
const ResetPasswordPage = lazy(() => import('../pages/ForgotPasswordPage').then((m) => ({ default: m.ResetPasswordPage })));
const ImportJdPage = lazy(() => import('../pages/ImportJdPage').then((m) => ({ default: m.ImportJdPage })));
const MyResumePage = lazy(() => import('../pages/MyResumePage').then((m) => ({ default: m.MyResumePage })));
const MatchResultPage = lazy(() => import('../pages/MatchResultPage').then((m) => ({ default: m.MatchResultPage })));
const MatchHistoryPage = lazy(() => import('../pages/MatchHistoryPage').then((m) => ({ default: m.MatchHistoryPage })));
const ApplicationsPage = lazy(() => import('../pages/ApplicationsPage').then((m) => ({ default: m.ApplicationsPage })));
const DashboardPage = lazy(() => import('../pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const AdminPage = lazy(() => import('../pages/AdminPage').then((m) => ({ default: m.AdminPage })));
const HelpPage = lazy(() => import('../pages/HelpPage').then((m) => ({ default: m.HelpPage })));
const ScreeningsPage = lazy(() => import('../pages/ScreeningsPage').then((m) => ({ default: m.ScreeningsPage })));
const NewScreeningPage = lazy(() => import('../pages/NewScreeningPage').then((m) => ({ default: m.NewScreeningPage })));
const ScreeningDetailPage = lazy(() =>
  import('../pages/ScreeningDetailPage').then((m) => ({ default: m.ScreeningDetailPage }))
);
const JobOpeningsPage = lazy(() => import('../pages/JobOpeningsPage').then((m) => ({ default: m.JobOpeningsPage })));
const TalentPoolPage = lazy(() => import('../pages/TalentPoolPage').then((m) => ({ default: m.TalentPoolPage })));
const ExploreJobsPage = lazy(() => import('../pages/ExploreJobsPage').then((m) => ({ default: m.ExploreJobsPage })));
const SettingsPage = lazy(() => import('../pages/SettingsPage').then((m) => ({ default: m.SettingsPage })));
const PipelinePage = lazy(() => import('../pages/PipelinePage').then((m) => ({ default: m.PipelinePage })));

export const AppRoutes: React.FC = () => {

  return (
    <Suspense fallback={<PageFallback />}>
      <Routes>
        {/* Public Routes */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/import-jd" element={<ImportJdPage />} />

        {/* Protected Routes (Authentication Required) */}
        <Route element={<ProtectedRoute />}>
          <Route element={<MainLayout />}>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/my-resume" element={<MyResumePage />} />
            <Route path="/explore-jobs" element={<ExploreJobsPage />} />
            {/* U6f: "So khớp mới" là hộp thoại; link cũ mở hộp thoại trên trang Kết quả match */}
            <Route path="/new-match" element={<Navigate to="/history?new=1" replace />} />
            <Route path="/matches/:id" element={<MatchResultPage />} />
            <Route path="/history" element={<MatchHistoryPage />} />
            <Route path="/applications" element={<ApplicationsPage />} />
            <Route path="/help" element={<HelpPage />} />
            <Route path="/settings" element={<SettingsPage />} />

            {/* Recruiter / Admin Only Routes */}
            <Route element={<RoleRoute allowedRoles={['ADMIN']} />}>
              <Route path="/admin" element={<AdminPage />} />
            </Route>

            <Route element={<RoleRoute allowedRoles={['RECRUITER', 'ADMIN']} />}>
              <Route path="/screenings" element={<ScreeningsPage />} />
              <Route path="/screenings/new" element={<NewScreeningPage />} />
              <Route path="/screenings/:id" element={<ScreeningDetailPage />} />
              <Route path="/talent-pool" element={<TalentPoolPage />} />
              <Route path="/jobs" element={<JobOpeningsPage />} />
              <Route path="/pipeline" element={<PipelinePage />} />
            </Route>
          </Route>
        </Route>

        {/* Fallback 404 Route */}
        <Route path="*" element={<Navigate to="/my-resume" replace />} />
      </Routes>
    </Suspense>
  );
};

export default AppRoutes;
