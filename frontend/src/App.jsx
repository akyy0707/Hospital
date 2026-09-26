import { BrowserRouter, Routes, Route } from "react-router-dom";
import { NotificationProvider } from "./context/NotificationContext";

import { BrowserRouter, Routes, Route } from "react-router-dom";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

// =====================================================
// LAYOUT
// =====================================================

import MainLayout from "./layouts/MainLayout";
import PatientLayout from "./layouts/PatientLayout";

// =====================================================
// PUBLIC PAGES
// =====================================================

import Welcome from "./pages/Welcome";
import Dashboard from "./pages/Dashboard";

import LabResults from "./pages/LabResults";
import ImagingResults from "./pages/ImagingResults";
import HealthArticles from "./pages/HealthArticles";
import News from "./pages/News";
import MainLayout from "./layouts/MainLayout";
import Welcome from "./pages/Welcome";
import Dashboard from "./pages/Dashboard";

import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import ForgotPassword from "./pages/auth/ForgotPassword";
import ResetPassword from "./pages/auth/ResetPassword";

import AdminDashboard from "./pages/AdminDashboard";

function App() {
  return (
    <NotificationProvider>
    <BrowserRouter>
      <Routes>
        {/* Trang Welcome */}
        <Route path="/" element={<Welcome />} />

        {/* Authentication */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        {/* Dashboard */}

        {/* =================================================
            PUBLIC
        ================================================= */}

        <Route
          path="/"
          element={<Welcome />}
        />

        <Route
          path="/dashboard"
          element={
            <MainLayout>
              <Dashboard />
            </MainLayout>
          }
        />

        {/* Xét nghiệm */}
        {/* =================================================
            OTHER MODULES
        ================================================= */}

        <Route
          path="/lab-results"
          element={<LabResults />}
        />

        {/* Hình ảnh */}
        <Route
          path="/imaging-results"
          element={<ImagingResults />}
        />

        {/* Tin tức */}
        <Route
          path="/news"
          element={<News />}
        />

        {/* Bài viết sức khỏe */}
        <Route
          path="/health-articles"
          element={<HealthArticles />}
        />

        {/* Không tìm thấy route */}
        <Route
          path="*"
          element={<Welcome />}
        />
        {/* =================================================
            PATIENT + APPOINTMENT
        ================================================= */}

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

        {/* =================================================
            DEPARTMENT
        ================================================= */}

        <Route
          path="/departments"
          element={<Departments />}
        />

        <Route
          path="/departments/:id"
          element={<DepartmentDetail />}
        />

        {/* =================================================
            DOCTOR
        ================================================= */}

        <Route
          path="/doctors"
          element={<Doctors />}
        />

        <Route
          path="/doctors/:id"
          element={<DoctorDetail />}
        />

        {/* =================================================
            DOCTOR SCHEDULE
        ================================================= */}

        <Route
          path="/doctor-schedules"
          element={<DoctorSchedules />}
        />

        {/* =================================================
            404
        ================================================= */}

        <Route
          path="*"
          element={<Dashboard />}
        />

        <Route
          path="/login"
          element={<Login />}
        />

        <Route
          path="/register"
          element={<Register />}
        />

        <Route
          path="/forgot-password"
          element={<ForgotPassword />}
        />

        <Route
          path="/reset-password"
          element={<ResetPassword />}
        />

        <Route
          path="/admin"
          element={<AdminDashboard />}
        />

      </Routes>
    </BrowserRouter>
</NotificationProvider>
    
  );
}

export default App;