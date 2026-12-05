import { NotificationProvider } from "./context/NotificationContext";

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";

// =====================================================
// LAYOUT
// =====================================================
import PatientLayout from "./layouts/PatientLayout";
import MainLayout from "./layouts/MainLayout";

// =====================================================
// PUBLIC PAGES
// =====================================================
import Welcome from "./pages/Welcome";
import Dashboard from "./pages/Dashboard";
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import ForgotPassword from "./pages/auth/ForgotPassword";
import ResetPassword from "./pages/auth/ResetPassword";

// =====================================================
// ADMIN
// =====================================================
import AdminDashboardLayout from "./layouts/AdminDashboardLayout";
import DoctorDashboardLayout from "./layouts/DoctorDashboardLayout";

import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminDepartments from "./pages/admin/AdminDepartments";
import AppointmentSlotsPage from "./pages/admin/AppointmentSlotsPage";
import UserManager from "./pages/admin/UserManager";
import AdminNotifications from "./pages/admin/AdminNotifications";
import DoctorDashboard from "./pages/doctor/DoctorDashboard";
import DoctorProfilePage from "./pages/doctor/DoctorProfilePage";
import DoctorSchedulesPage from "./pages/doctor/DoctorSchedulesPage";
import DoctorAppointmentsPage from "./pages/doctor/DoctorAppointmentsPage";
import DoctorPatientsPage from "./pages/doctor/DoctorPatientsPage";
import DoctorQrScannerPage from "./pages/doctor/DoctorQrScannerPage";
import DoctorEncounterPage from "./pages/doctor/DoctorEncounterPage";
import DoctorEncounterQueuePage from "./pages/doctor/DoctorEncounterQueuePage";

// =====================================================
// OTHER MODULES
// =====================================================
import LabResults from "./pages/LabResults";
import ImagingResults from "./pages/ImagingResults";
import HealthArticles from "./pages/HealthArticles";
import News from "./pages/News";
import MedicineManagement from "./pages/MedicineManagement";
import MedicalRecordsWorkspace from "./pages/MedicalRecordsWorkspace";
import PharmacyWorkspace from "./pages/PharmacyWorkspace";
import InvoiceDashboard from "./pages/billing/InvoiceDashboard";

// =====================================================
// PATIENT
// =====================================================
import PatientProfilePage from "./pages/patient/PatientProfilePage";
import MedicalHistoryPage from "./pages/patient/MedicalHistoryPage";
import PatientAppointmentsPage from "./pages/patient/PatientAppointmentsPage";
import PatientInvoicesPage from "./pages/patient/PatientInvoicesPage";
import PatientEncountersPage from "./pages/patient/PatientEncountersPage";
import PatientEncounterDetailPage from "./pages/patient/PatientEncounterDetailPage";
import ReceptionPage from "./pages/staff/ReceptionPage";
import NursePage from "./pages/staff/NursePage";
import TechnicianPage from "./pages/staff/TechnicianPage";
import AccountingPage from "./pages/staff/AccountingPage";
import HrPage from "./pages/staff/HrPage";
import StaffSchedulesPage from "./pages/staff/StaffSchedulesPage";

// =====================================================
// APPOINTMENTS
// =====================================================
import DoctorSearchPage from "./pages/appointment/DoctorSearchPage";
import BookAppointmentPage from "./pages/appointment/BookAppointmentPage";
import AutoBookAppointmentPage from "./pages/appointment/AutoBookAppointmentPage";
import AppointmentDetailPage from "./pages/appointment/AppointmentDetailPage";

// =====================================================
// DEPARTMENT
// =====================================================
import Departments from "./pages/departments/Departments";
import DepartmentDetail from "./pages/departments/DepartmentDetail";

// =====================================================
// DOCTOR
// =====================================================
import Doctors from "./pages/doctors/Doctors";
import DoctorDetail from "./pages/doctors/DoctorDetail";
// =====================================================
// DOCTOR SCHEDULE
// =====================================================
import DoctorSchedules from "./pages/schedules/DoctorSchedules";
import RequirePermission from "./components/RequirePermission";
import { PERMISSIONS as P, WORK_AREAS, hasPermission } from "./utils/permissions";
import RolesPage from "./pages/admin/RolesPage";

function ContentPageLayout({ children }) {
  return hasPermission(P.CONTENT_MANAGE) ? (
    <AdminDashboardLayout>{children}</AdminDashboardLayout>
  ) : (
    <MainLayout>{children}</MainLayout>
  );
}

function RequireAuth({ children }) {
  const location = useLocation();

  if (!localStorage.getItem("token")) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location }}
      />
    );
  }

  return children;
}

function App() {
  return (
    <NotificationProvider>
      <BrowserRouter>
        <Routes>

          {/* =====================================================
              PUBLIC
          ===================================================== */}

          {/* Welcome */}
          <Route path="/" element={<Welcome />} />

          {/* =====================================================
              DASHBOARD
          ===================================================== */}

          <Route
            path="/dashboard"
            element={
              <MainLayout>
                <Dashboard />
              </MainLayout>
            }
          />


          {/* =====================================================
              OTHER MODULES
          ===================================================== */}

          {/* Xét nghiệm */}
          <Route
            path="/lab-results"
            element={
              <MainLayout>
                <LabResults />
              </MainLayout>
            }
          />

          {/* Hình ảnh */}
          <Route
            path="/imaging-results"
            element={
              <MainLayout>
                <ImagingResults />
              </MainLayout>
            }
          />

          {/* Tin tức */}
          <Route
            path="/news"
            element={<ContentPageLayout><News /></ContentPageLayout>}
          />

          {/* Bài viết sức khỏe */}
          <Route
            path="/health-articles"
            element={<ContentPageLayout><HealthArticles /></ContentPageLayout>}
          />

          {/* Medical records and medicines */}
          <Route
            path="/medical-record"
            element={
              <RequirePermission permissions={[P.CLINICAL_WRITE, P.CLINICAL_READ_ALL]}>
                <div className="medical-module-shell">
                  <MainLayout>
                    <MedicalRecordsWorkspace />
                  </MainLayout>
                </div>
              </RequirePermission>
            }
          />

          <Route
            path="/medicine-management"
            element={
              <RequirePermission permissions={[P.MEDICINES_MANAGE]}>
                <div className="medical-module-shell">
                  <MainLayout>
                    <MedicineManagement />
                  </MainLayout>
                </div>
              </RequirePermission>
            }
          />

          <Route
            path="/pharmacy"
            element={
              <RequirePermission permissions={[P.PHARMACY_DISPENSE, P.PHARMACY_INVENTORY]}>
                <MainLayout>
                  <PharmacyWorkspace />
                </MainLayout>
              </RequirePermission>
            }
          />

          <Route
            path="/reception"
            element={
              <RequirePermission permissions={[P.APPOINTMENTS_MANAGE, P.ENCOUNTERS_CHECKIN]}>
                <MainLayout>
                  <ReceptionPage />
                </MainLayout>
              </RequirePermission>
            }
          />
          <Route
            path="/nurse"
            element={
              <RequirePermission permissions={[P.ENCOUNTERS_QUEUE]}>
                <MainLayout>
                  <NursePage />
                </MainLayout>
              </RequirePermission>
            }
          />
          <Route
            path="/technician"
            element={
              <RequirePermission permissions={[P.SERVICE_ORDERS_RESULTS]}>
                <MainLayout>
                  <TechnicianPage />
                </MainLayout>
              </RequirePermission>
            }
          />
          <Route
            path="/accounting"
            element={
              <RequirePermission permissions={[P.REPORTS_FINANCE, P.EXPENSES_MANAGE]}>
                <AdminDashboardLayout>
                  <AccountingPage />
                </AdminDashboardLayout>
              </RequirePermission>
            }
          />
          <Route
            path="/hr"
            element={
<<<<<<< HEAD
              <RequirePermission permissions={[P.STAFF_MANAGE, P.PAYROLL_MANAGE]}>
                <AdminDashboardLayout>
=======
              <RequirePermission permissions={[P.STAFF_MANAGE, P.PAYROLL_MANAGE, P.STAFF_SCHEDULES_MANAGE, P.DOCTOR_SCHEDULES_MANAGE]}>
                <MainLayout>
>>>>>>> 1d7d84e2b3fe1261683c47a34ca359186bf80873
                  <HrPage />
                </AdminDashboardLayout>
              </RequirePermission>
            }
          />
          <Route
            path="/staff-schedules"
            element={
              <RequirePermission permissions={[P.STAFF_SCHEDULES_ACCESS, P.STAFF_SCHEDULES_MANAGE]}>
                <MainLayout>
                  <div className="container py-4"><StaffSchedulesPage /></div>
                </MainLayout>
              </RequirePermission>
            }
          />
          <Route
            path="/cashier"
            element={
              <RequirePermission permissions={[P.BILLING_COLLECT]}>
                <InvoiceDashboard />
              </RequirePermission>
            }
          />


          {/* =====================================================
              PATIENT + APPOINTMENT
          ===================================================== */}

          <Route element={<PatientLayout />}>

            {/* Patient Profile */}
            <Route
              path="/patient/profile"
              element={<PatientProfilePage />}
            />

            {/* Medical History */}
            <Route
              path="/patient/medical-history"
              element={<MedicalHistoryPage />}
            />

            {/* My Appointments */}
            <Route
              path="/patient/appointments"
              element={<PatientAppointmentsPage />}
            />

            <Route
              path="/patient/encounters"
              element={<PatientEncountersPage />}
            />
            <Route
              path="/patient/encounters/:encounterId"
              element={<PatientEncounterDetailPage />}
            />
            <Route
              path="/patient/invoices"
              element={<PatientInvoicesPage />}
            />

            {/* Search Doctor */}
            <Route
              path="/appointments/doctors"
              element={<DoctorSearchPage />}
            />

            <Route
              path="/doctors"
              element={<DoctorSearchPage />}
            />

            {/* Book Appointment */}
            <Route
              path="/appointments/book"
              element={
                <RequireAuth>
                  <BookAppointmentPage />
                </RequireAuth>
              }
            />

            <Route
              path="/appointments/book-by-department"
              element={
                <RequireAuth>
                  <AutoBookAppointmentPage />
                </RequireAuth>
              }
            />

            {/* Appointment Detail */}
            <Route
              path="/appointments/:id"
              element={<AppointmentDetailPage />}
            />

          </Route>

          <Route
            path="/doctor"
            element={
              <RequirePermission permissions={[P.DOCTOR_WORKSPACE]}>
                <DoctorDashboardLayout />
              </RequirePermission>
            }
          >
            <Route index element={<DoctorDashboard />} />
            <Route path="dashboard" element={<Navigate to="/doctor" replace />} />
            <Route path="profile" element={<DoctorProfilePage />} />
            <Route path="schedules" element={<DoctorSchedulesPage />} />
            <Route path="appointments" element={<DoctorAppointmentsPage />} />
            <Route path="encounters" element={<DoctorEncounterQueuePage />} />
            <Route path="encounters/:encounterId" element={<DoctorEncounterPage />} />
            <Route path="patients" element={<DoctorPatientsPage />} />
            <Route path="scan-qr" element={<DoctorQrScannerPage />} />
          </Route>


          {/* =====================================================
              DEPARTMENT
          ===================================================== */}

          <Route
            path="/departments"
            element={<Departments />}
          />

          <Route
            path="/departments/:id"
            element={<DepartmentDetail />}
          />


          {/* =====================================================
              DOCTOR
          ===================================================== */}

          <Route
            path="/doctors/:id"
            element={<DoctorDetail />}
          />


          {/* =====================================================
              DOCTOR SCHEDULE
          ===================================================== */}

          <Route
            path="/doctor-schedules"
            element={<Navigate to="/doctor/schedules" replace />}
          />


          {/* =====================================================
              ADMIN
          ===================================================== */}

          <Route
            path="/admin"
            element={
              <RequirePermission permissions={WORK_AREAS[0].permissions}>
                <AdminDashboardLayout />
              </RequirePermission>
            }
          >
            <Route
              index
              element={
                <AdminDashboard />
              }
            />

            <Route
              path="users"
              element={
                <UserManager />
              }
            />

            <Route
              path="notifications"
              element={<AdminNotifications />}
            />

            <Route
              path="departments"
              element={
                <AdminDepartments />
              }
            />

            <Route
              path="departments/:id"
              element={<DepartmentDetail adminMode />}
            />

            <Route
              path="doctors"
              element={
                <Doctors />
              }
            />

            <Route
              path="doctors/:id"
              element={<DoctorDetail adminMode />}
            />

            <Route
              path="schedules"
              element={
                <DoctorSchedules />
              }
            />

            <Route
              path="appointment-slots"
              element={<AppointmentSlotsPage />}
            />

            <Route
              path="payments"
              element={<InvoiceDashboard />}
            />

            <Route
              path="roles"
              element={
                <RequirePermission permissions={[P.ROLES_MANAGE]}>
                  <RolesPage />
                </RequirePermission>
              }
            />

          </Route>

          {/* Authentication */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route
            path="/forgot-password"
            element={<ForgotPassword />}
          />
          <Route
            path="/reset-password"
            element={<ResetPassword />}
          /> 

          {/* =====================================================
              404
          ===================================================== */}

          <Route
            path="*"
            element={<Navigate to="/" replace />}
          />

        </Routes>
      </BrowserRouter>
    </NotificationProvider>
  );
}

export default App;
