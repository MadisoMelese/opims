import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { Suspense, lazy } from 'react';
import ProtectedRoute from './components/common/ProtectedRoute';
import Layout from './components/common/Layout';
import {
  CAN_REGISTER_INMATE,
  CAN_VIEW_VISITS,
  CAN_VIEW_MEDICAL,
  CAN_MANAGE_USERS,
  CAN_VIEW_POPULATION,
} from './config/permissions';

// ─── Lazy pages ────────────────────────────────────────────────────────────────
const Login          = lazy(() => import('./pages/Login'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const Landing        = lazy(() => import('./pages/Landing'));
const Dashboard      = lazy(() => import('./pages/Dashboard'));
const InmateList     = lazy(() => import('./pages/inmates/InmateList'));
const InmateForm     = lazy(() => import('./pages/inmates/InmateForm'));
const InmateProfile  = lazy(() => import('./pages/inmates/InmateProfile'));
const VisitationPage = lazy(() => import('./pages/visitation/VisitationPage'));
const MedicalPage    = lazy(() => import('./pages/medical/MedicalPage'));
const ReportsPage    = lazy(() => import('./pages/reports/ReportsPage'));
const UsersPage      = lazy(() => import('./pages/admin/UsersPage'));
const VisitorManagementPage = lazy(() => import('./pages/admin/VisitorManagementPage'));
const ProfilePage    = lazy(() => import('./pages/profile/ProfilePage'));
const VisitorPortal  = lazy(() => import('./pages/visitor/VisitorPortal'));

// ─── Shared UI ─────────────────────────────────────────────────────────────────
const Spinner = () => (
  <div className="min-h-screen flex items-center justify-center">
    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
  </div>
);

const Unauthorized = () => (
  <div className="min-h-screen flex items-center justify-center bg-gray-50">
    <div className="text-center max-w-sm">
      <div className="text-5xl mb-4">🔒</div>
      <h1 className="text-xl font-bold text-gray-800 mb-2">Access Denied</h1>
      <p className="text-gray-500 text-sm">
        Your role does not have permission to view this page.
        Contact your administrator if you believe this is an error.
      </p>
    </div>
  </div>
);

// Layout wrapper — all protected pages share this shell
const AppLayout = () => (
  <Layout>
    <Outlet />
  </Layout>
);

// ─── App ───────────────────────────────────────────────────────────────────────
const App = () => (
  <BrowserRouter>
    <Suspense fallback={<Spinner />}>
      <Routes>
        {/* ── Public ── */}
        <Route path="/"                 element={<Landing />} />
        <Route path="/login"            element={<Login />} />
        <Route path="/forgot-password"  element={<ForgotPassword />} />
        <Route path="/visit"            element={<VisitorPortal />} />
        <Route path="/unauthorized"     element={<Unauthorized />} />

        {/* ── All authenticated users ── */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            {/* Dashboard — everyone sees it, content is role-filtered inside */}
            <Route path="/dashboard" element={<Dashboard />} />

            {/* Inmate list — everyone can view */}
            <Route path="/inmates" element={<InmateList />} />

            {/* Inmate profile — everyone can view, actions filtered inside */}
            <Route path="/inmates/:id" element={<InmateProfile />} />

            {/* Profile — every authenticated user */}
            <Route path="/profile" element={<ProfilePage />} />
          </Route>
        </Route>

        {/* ── Inmate registration & editing — admin + registrar only ── */}
        <Route element={<ProtectedRoute roles={CAN_REGISTER_INMATE} />}>
          <Route element={<AppLayout />}>
            <Route path="/inmates/new"      element={<InmateForm />} />
            <Route path="/inmates/:id/edit" element={<InmateForm />} />
          </Route>
        </Route>

        {/* ── Visitation portal — admin + prison officer only ── */}
        <Route element={<ProtectedRoute roles={CAN_VIEW_VISITS} />}>
          <Route element={<AppLayout />}>
            <Route path="/visitations" element={<VisitationPage />} />
          </Route>
        </Route>

        {/* ── Medical records — admin + medical staff only ── */}
        <Route element={<ProtectedRoute roles={CAN_VIEW_MEDICAL} />}>
          <Route element={<AppLayout />}>
            <Route path="/medical"          element={<MedicalPage />} />
            <Route path="/medical/:inmateId" element={<MedicalPage />} />
          </Route>
        </Route>

        {/* ── Reports — admin + registrar + officer (not medical) ── */}
        <Route element={<ProtectedRoute roles={CAN_VIEW_POPULATION} />}>
          <Route element={<AppLayout />}>
            <Route path="/reports" element={<ReportsPage />} />
          </Route>
        </Route>

        {/* ── User management — admin only ── */}
        <Route element={<ProtectedRoute roles={CAN_MANAGE_USERS} />}>
          <Route element={<AppLayout />}>
            <Route path="/users"           element={<UsersPage />} />
            <Route path="/admin/visitors"  element={<VisitorManagementPage />} />
          </Route>
        </Route>

        {/* ── Fallbacks ── */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  </BrowserRouter>
);

export default App;
