import { Routes, Route } from 'react-router-dom';
import AppLayout from '../components/layout/AppLayout';

// Public Pages
import Home from '../pages/public/Home';
import ScholarshipPortal from '../pages/public/ScholarshipPortal';

// Auth Pages
import Login from '../pages/auth/Login';
import Register from '../pages/auth/Register';
import VerifyEmail from '../pages/auth/VerifyEmail';

// Applicant Pages
import Dashboard from '../pages/applicant/Dashboard';
import ProfileSetup from '../pages/applicant/ProfileSetup';
import ApplicationList from '../pages/applicant/ApplicationList';
import ApplicationForm from '../pages/applicant/ApplicationForm';
import ApplicantDisbursements from '../pages/applicant/Disbursements';

// Reviewer Pages
import ReviewerDashboard from '../pages/reviewer/ReviewerDashboard';
import ReviewApplications from '../pages/reviewer/ReviewApplications';
import ScholarshipReviewQueue from '../pages/reviewer/ScholarshipReviewQueue';
import ApplicationReview from '../pages/reviewer/ApplicationReview';

// Admin Pages
import AdminDashboard from '../pages/admin/AdminDashboard';
import ManageScholarships from '../pages/admin/ManageScholarships';
import Disbursements from '../pages/admin/Disbursements';
import AcademicMonitoring from '../pages/admin/AcademicMonitoring';
import Announcements from '../pages/admin/Announcements';
import ExportData from '../pages/admin/ExportData';

// Super Admin Pages
import SuperAdminDashboard from '../pages/superadmin/SuperAdminDashboard';
import ManageAccounts from '../pages/superadmin/ManageAccounts';

// Shared Pages
import Notifications from '../pages/shared/Notifications';
import StatusTracker from '../pages/applicant/StatusTracker';
import GradeSubmission from '../pages/applicant/GradeSubmission';
import RenewalForm from '../pages/applicant/RenewalForm';
import LogActivity from '../pages/shared/LogActivity';

import PrivateRoute from './PrivateRoute';

const AppRouter = () => {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        {/* Public Routes */}
        <Route path="/" element={<Home />} />
        <Route path="/scholarships" element={<ScholarshipPortal />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/verify-email" element={<VerifyEmail />} />

        {/* Applicant Routes */}
        <Route element={<PrivateRoute allowedRoles={['APPLICANT']} />}>
          <Route path="/applicant/dashboard" element={<Dashboard />} />
          <Route path="/applicant/profile" element={<ProfileSetup />} />
          <Route path="/applicant/applications" element={<ApplicationList />} />
          <Route path="/applicant/apply/:scholarshipId" element={<ApplicationForm />} />
          <Route path="/applicant/scholarships/:scholarshipId/renew" element={<RenewalForm />} />
          <Route path="/applicant/applications/:applicationId/edit" element={<ApplicationForm />} />
          <Route path="/applicant/applications/:id/status" element={<StatusTracker />} />
          <Route path="/applicant/grades" element={<GradeSubmission />} />
          <Route path="/applicant/disbursements" element={<ApplicantDisbursements />} />
        </Route>

        {/* Reviewer Routes */}
        <Route element={<PrivateRoute allowedRoles={['REVIEWER', 'ADMIN']} />}>
          <Route path="/reviewer/dashboard" element={<ReviewerDashboard />} />
          <Route path="/reviewer/applications" element={<ReviewApplications />} />
          <Route path="/reviewer/applications/scholarship/:scholarshipId" element={<ScholarshipReviewQueue />} />
          <Route path="/reviewer/applications/:applicationId" element={<ApplicationReview />} />
          <Route path="/reviewer/activity" element={<LogActivity />} />
        </Route>

        {/* Admin Routes */}
        <Route element={<PrivateRoute allowedRoles={['ADMIN']} />}>
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/scholarships" element={<ManageScholarships />} />
          <Route path="/admin/disbursements" element={<Disbursements />} />
          <Route path="/admin/grades/at-risk" element={<AcademicMonitoring />} />
          <Route path="/admin/announcements" element={<Announcements />} />
          <Route path="/admin/export" element={<ExportData />} />
          <Route path="/admin/activity" element={<LogActivity />} />
        </Route>

        {/* Super Admin Routes */}
        <Route element={<PrivateRoute allowedRoles={['SUPER_ADMIN']} />}>
          <Route path="/superadmin/dashboard" element={<SuperAdminDashboard />} />
          <Route path="/superadmin/accounts" element={<ManageAccounts />} />
          <Route path="/superadmin/announcements" element={<Announcements />} />
          <Route path="/superadmin/activity" element={<LogActivity />} />
        </Route>

        {/* Shared Authenticated Routes */}
        <Route element={<PrivateRoute />}>
          <Route path="/notifications" element={<Notifications />} />
        </Route>

        {/* 404 */}
        <Route path="*" element={<div className="p-8 text-center text-2xl font-bold">404 - Not Found</div>} />
      </Route>
    </Routes>
  );
};

export default AppRouter;
