import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ToastProvider } from '@/shared/toast/ToastContext';
import { AppLayout } from '@/shared/layout/AppLayout';
import { RequireRole } from '@/auth/RequireRole';
import { LandingPage } from '@/landing/LandingPage';
import { LoginPage } from '@/auth/LoginPage';
import { RegisterPage } from '@/auth/RegisterPage';
import { ForgotPasswordPage } from '@/auth/ForgotPasswordPage';
import { StudentDashboardPage } from '@/student/StudentDashboardPage';
import { StudentProfilePage } from '@/student/StudentProfilePage';
import { EligibilityPage } from '@/eligibility/EligibilityPage';
import { CompaniesPage } from '@/companies/CompaniesPage';
import { MyApplicationsPage } from '@/applications/MyApplicationsPage';
import { StudentAssignmentsPage } from '@/assignments/StudentAssignmentsPage';
import { StudentTestsPage } from '@/tests/StudentTestsPage';
import { TakeTestPage } from '@/tests/TakeTestPage';
import { StudentPerformancePage } from '@/performance/StudentPerformancePage';
import { NotificationsPage } from '@/notifications/NotificationsPage';
import { SettingsPage } from '@/shared/pages/SettingsPage';
import { AdminDashboardPage } from '@/admin/AdminDashboardPage';
import { AdminStudentsPage } from '@/admin/AdminStudentsPage';
import { AdminStudentDetailPage } from '@/admin/AdminStudentDetailPage';
import { AdminCompaniesPage } from '@/companies/AdminCompaniesPage';
import { AdminCompanyDetailPage } from '@/companies/AdminCompanyDetailPage';
import { AdminAssignmentsPage } from '@/assignments/AdminAssignmentsPage';
import { AdminTestsPage } from '@/tests/AdminTestsPage';
import { AdminPlacementPage } from '@/admin/AdminPlacementPage';
import { AdminReportsPage } from '@/reports/AdminReportsPage';

export default function App() {
  return (
    <ToastProvider>
      <HashRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login/:role" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />

          <Route path="/student" element={<RequireRole role="student"><AppLayout /></RequireRole>}>
            <Route index element={<StudentDashboardPage />} />
            <Route path="profile" element={<StudentProfilePage />} />
            <Route path="eligibility" element={<EligibilityPage />} />
            <Route path="companies" element={<CompaniesPage />} />
            <Route path="applications" element={<MyApplicationsPage />} />
            <Route path="assignments" element={<StudentAssignmentsPage />} />
            <Route path="assignments/:id" element={<StudentAssignmentsPage />} />
            <Route path="tests" element={<StudentTestsPage />} />
            <Route path="tests/:id/take" element={<TakeTestPage />} />
            <Route path="performance" element={<StudentPerformancePage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/student" replace />} />
          </Route>

          <Route path="/admin" element={<RequireRole role="admin"><AppLayout /></RequireRole>}>
            <Route index element={<AdminDashboardPage />} />
            <Route path="students" element={<AdminStudentsPage />} />
            <Route path="students/:id" element={<AdminStudentDetailPage />} />
            <Route path="companies" element={<AdminCompaniesPage />} />
            <Route path="companies/:id" element={<AdminCompanyDetailPage />} />
            <Route path="assignments" element={<AdminAssignmentsPage />} />
            <Route path="tests" element={<AdminTestsPage />} />
            <Route path="placements" element={<AdminPlacementPage />} />
            <Route path="reports" element={<AdminReportsPage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </HashRouter>
    </ToastProvider>
  );
}
