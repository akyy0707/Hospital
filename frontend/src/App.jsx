import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

// Layout
import MainLayout from "./layouts/MainLayout";
import PatientLayout from "./layouts/PatientLayout";

// Pages
import Welcome from "./pages/Welcome";
import Dashboard from "./pages/Dashboard";
import LabResults from "./pages/LabResults";
import ImagingResults from "./pages/ImagingResults";
import HealthArticles from "./pages/HealthArticles";
import News from "./pages/News";
import MedicineManagement from "./pages/MedicineManagement";
import MedicalRecordsWorkspace from "./pages/MedicalRecordsWorkspace";

// Patient
import PatientProfilePage from "./pages/patient/PatientProfilePage";
import MedicalHistoryPage from "./pages/patient/MedicalHistoryPage";
import PatientAppointmentsPage from "./pages/patient/PatientAppointmentsPage";

// Appointment
import DoctorSearchPage from "./pages/appointment/DoctorSearchPage";
import BookAppointmentPage from "./pages/appointment/BookAppointmentPage";
import AppointmentDetailPage from "./pages/appointment/AppointmentDetailPage";

// Auth
import Login from "./pages/login"; // Lưu ý: Tên thư mục/file nên đồng nhất viết hoa hay viết thường (ví dụ: Login)
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/resetPassword"; // Nên cân nhắc đổi tên file thành ResetPassword.js

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* =========================
            PUBLIC & AUTH
        ========================= */}
        <Route path="/" element={<Welcome />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        {/* =========================
            DASHBOARD & MANAGEMENT
        ========================= */}
        <Route
          path="/dashboard"
          element={
            <MainLayout>
              <Dashboard />
            </MainLayout>
          }
        />
        
        <Route
          path="/medicine-management"
          element={
            <MainLayout>
              <MedicineManagement />
            </MainLayout>
          }
        />
        
        <Route
          path="/medical-history"
          element={
            <MainLayout>
              <MedicalRecordsWorkspace />
            </MainLayout>
          }
        />
        
        <Route
          path="/medical-record"
          element={
            <MainLayout>
              <MedicalRecordsWorkspace />
            </MainLayout>
          }
        />

        {/* =========================
            OTHER MODULES
        ========================= */}
        <Route path="/lab-results" element={<LabResults />} />
        <Route path="/imaging-results" element={<ImagingResults />} />
        <Route path="/news" element={<News />} />
        <Route path="/health-articles" element={<HealthArticles />} />

        {/* =========================
            PATIENT MODULE (Nested)
        ========================= */}
        <Route element={<PatientLayout />}>
          {/* Patient Profile */}
          <Route path="/patient/profile" element={<PatientProfilePage />} />
          {/* Medical History */}
          <Route path="/patient/medical-history" element={<MedicalHistoryPage />} />
          {/* My Appointments */}
          <Route path="/patient/appointments" element={<PatientAppointmentsPage />} />

          {/* Appointment Module */}
          <Route path="/appointments/doctors" element={<DoctorSearchPage />} />
          <Route path="/appointments/book" element={<BookAppointmentPage />} />
          <Route path="/appointments/:id" element={<AppointmentDetailPage />} />
        </Route>

        {/* =========================
            404 NOT FOUND
        ========================= */}
        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;