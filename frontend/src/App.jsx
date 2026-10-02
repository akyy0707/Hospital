import { NotificationProvider } from "./context/NotificationContext";

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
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

// =====================================================
// ADMIN
// =====================================================
import AdminDashboard from "./pages/admin/AdminDashboard";

// =====================================================
// OTHER MODULES
// =====================================================
import LabResults from "./pages/LabResults";
import ImagingResults from "./pages/ImagingResults";
import HealthArticles from "./pages/HealthArticles";
import News from "./pages/News";
import MedicineManagement from "./pages/MedicineManagement";
import MedicalRecordsWorkspace from "./pages/MedicalRecordsWorkspace";

// =====================================================
// PATIENT
// =====================================================
import PatientProfilePage from "./pages/patient/PatientProfilePage";
import MedicalHistoryPage from "./pages/patient/MedicalHistoryPage";
import PatientAppointmentsPage from "./pages/patient/PatientAppointmentsPage";

// =====================================================
// APPOINTMENTS
// =====================================================
import DoctorSearchPage from "./pages/appointment/DoctorSearchPage";
import BookAppointmentPage from "./pages/appointment/BookAppointmentPage";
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

          {/* Authentication */}
          <Route path="/login" element={<Navigate to="/" replace />} />
          <Route path="/register" element={<Navigate to="/" replace />} />
          <Route path="/forgot-password" element={<Navigate to="/" replace />} />
          <Route path="/reset-password" element={<Navigate to="/" replace />} />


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
            element={
              <MainLayout>
                <News />
              </MainLayout>
            }
          />

          {/* Bài viết sức khỏe */}
          <Route
            path="/health-articles"
            element={
              <MainLayout>
                <HealthArticles />
              </MainLayout>
            }
          />

          {/* Medical records and medicines */}
          <Route
            path="/medical-record"
            element={
              <div className="medical-module-shell">
                <MainLayout>
                  <MedicalRecordsWorkspace />
                </MainLayout>
              </div>
            }
          />

          <Route
            path="/medicine-management"
            element={
              <div className="medical-module-shell">
                <MainLayout>
                  <MedicineManagement />
                </MainLayout>
              </div>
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

            {/* Search Doctor */}
            <Route
              path="/appointments/doctors"
              element={<DoctorSearchPage />}
            />

            {/* Book Appointment */}
            <Route
              path="/appointments/book"
              element={<BookAppointmentPage />}
            />

            {/* Appointment Detail */}
            <Route
              path="/appointments/:id"
              element={<AppointmentDetailPage />}
            />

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
            path="/doctors"
            element={<Doctors />}
          />

          <Route
            path="/doctors/:id"
            element={<DoctorDetail />}
          />


          {/* =====================================================
              DOCTOR SCHEDULE
          ===================================================== */}

          <Route
            path="/doctor-schedules"
            element={<DoctorSchedules />}
          />


          {/* =====================================================
              ADMIN
          ===================================================== */}

          <Route path="/admin" element={<AdminDashboard />} />

        <Route path="/admin/*" element={
          <div className="p-8 text-center text-gray-500 font-semibold">
            Trang này đang được phát triển...
          </div>
         } />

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
