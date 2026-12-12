import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './routes/ProtectedRoute';

// Public pages
import HomePage from './pages/public/HomePage';
import JobsPage from './pages/public/JobsPage';
import JobDetailsPage from './pages/public/JobDetailsPage';
import CompaniesPage from './pages/public/CompaniesPage';
import StaticInfoPage from './pages/public/StaticInfoPage';

// Auth pages
import LoginPage from './pages/auth/LoginPage';
import RegisterChoicePage from './pages/auth/RegisterChoicePage';
import RegisterJobSeekerPage from './pages/auth/RegisterJobSeekerPage';
import RegisterRecruiterPage from './pages/auth/RegisterRecruiterPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import ResetPasswordPage from './pages/auth/ResetPasswordPage';

// Job Seeker pages
import JobSeekerDashboardPage from './pages/jobSeeker/JobSeekerDashboardPage';
import JobSeekerProfilePage from './pages/jobSeeker/JobSeekerProfilePage';
import ResumeManagementPage from './pages/jobSeeker/ResumeManagementPage';
import JobSeekerFindJobsPage from './pages/jobSeeker/JobSeekerFindJobsPage';
import MyApplicationsPage from './pages/jobSeeker/MyApplicationsPage';
import SavedJobsPage from './pages/jobSeeker/SavedJobsPage';
import MyInterviewsPage from './pages/jobSeeker/MyInterviewsPage';
import ResumeAnalyzerPage from './pages/jobSeeker/ResumeAnalyzerPage';

// Recruiter pages
import RecruiterDashboardPage from './pages/recruiter/RecruiterDashboardPage';
import CompanyProfilePage from './pages/recruiter/CompanyProfilePage';
import PostJobPage from './pages/recruiter/PostJobPage';
import ManageJobsPage from './pages/recruiter/ManageJobsPage';
import ManageApplicantsPage from './pages/recruiter/ManageApplicantsPage';
import RecruiterInterviewsPage from './pages/recruiter/RecruiterInterviewsPage';

// Admin pages
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminRecruitersPage from './pages/admin/AdminRecruitersPage';
import AdminCompaniesPage from './pages/admin/AdminCompaniesPage';
import AdminJobsPage from './pages/admin/AdminJobsPage';
import AdminApplicationsPage from './pages/admin/AdminApplicationsPage';
import AdminReportsPage from './pages/admin/AdminReportsPage';
import AdminAnalyticsPage from './pages/admin/AdminAnalyticsPage';
import AdminAnnouncementsPage from './pages/admin/AdminAnnouncementsPage';

// Shared pages
import NotificationsPage from './pages/shared/NotificationsPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<HomePage />} />
          <Route path="/jobs" element={<JobsPage />} />
          <Route path="/jobs/:id" element={<JobDetailsPage />} />
          <Route path="/companies" element={<CompaniesPage />} />
          <Route path="/about" element={<StaticInfoPage pageKey="about" />} />
          <Route path="/contact" element={<StaticInfoPage pageKey="contact" />} />
          <Route path="/privacy-policy" element={<StaticInfoPage pageKey="privacy" />} />
          <Route path="/terms" element={<StaticInfoPage pageKey="terms" />} />

          {/* Authentication Routes */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterChoicePage />} />
          <Route path="/register/job-seeker" element={<RegisterJobSeekerPage />} />
          <Route path="/register/recruiter" element={<RegisterRecruiterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />

          {/* Job Seeker Routes */}
          <Route
            path="/job-seeker/dashboard"
            element={
              <ProtectedRoute allowedRoles={['JOB_SEEKER']}>
                <JobSeekerDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/job-seeker/profile"
            element={
              <ProtectedRoute allowedRoles={['JOB_SEEKER']}>
                <JobSeekerProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/job-seeker/resume"
            element={
              <ProtectedRoute allowedRoles={['JOB_SEEKER']}>
                <ResumeManagementPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/job-seeker/find-jobs"
            element={
              <ProtectedRoute allowedRoles={['JOB_SEEKER']}>
                <JobSeekerFindJobsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/job-seeker/applications"
            element={
              <ProtectedRoute allowedRoles={['JOB_SEEKER']}>
                <MyApplicationsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/job-seeker/saved-jobs"
            element={
              <ProtectedRoute allowedRoles={['JOB_SEEKER']}>
                <SavedJobsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/job-seeker/interviews"
            element={
              <ProtectedRoute allowedRoles={['JOB_SEEKER']}>
                <MyInterviewsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/job-seeker/resume-analyzer"
            element={
              <ProtectedRoute allowedRoles={['JOB_SEEKER']}>
                <ResumeAnalyzerPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/job-seeker/notifications"
            element={
              <ProtectedRoute allowedRoles={['JOB_SEEKER']}>
                <NotificationsPage />
              </ProtectedRoute>
            }
          />

          {/* Recruiter Routes */}
          <Route
            path="/recruiter/dashboard"
            element={
              <ProtectedRoute allowedRoles={['RECRUITER']}>
                <RecruiterDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/recruiter/company"
            element={
              <ProtectedRoute allowedRoles={['RECRUITER']}>
                <CompanyProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/recruiter/post-job"
            element={
              <ProtectedRoute allowedRoles={['RECRUITER']}>
                <PostJobPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/recruiter/jobs/:id/edit"
            element={
              <ProtectedRoute allowedRoles={['RECRUITER']}>
                <PostJobPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/recruiter/jobs"
            element={
              <ProtectedRoute allowedRoles={['RECRUITER']}>
                <ManageJobsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/recruiter/applicants"
            element={
              <ProtectedRoute allowedRoles={['RECRUITER']}>
                <ManageApplicantsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/recruiter/interviews"
            element={
              <ProtectedRoute allowedRoles={['RECRUITER']}>
                <RecruiterInterviewsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/recruiter/notifications"
            element={
              <ProtectedRoute allowedRoles={['RECRUITER']}>
                <NotificationsPage />
              </ProtectedRoute>
            }
          />

          {/* Admin Routes */}
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminUsersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/recruiters"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminRecruitersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/companies"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminCompaniesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/jobs"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminJobsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/applications"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminApplicationsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/reports"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminReportsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/analytics"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminAnalyticsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/announcements"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminAnnouncementsPage />
              </ProtectedRoute>
            }
          />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
