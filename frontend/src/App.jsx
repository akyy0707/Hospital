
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

// =====================================================
// AUTHENTICATION
// =====================================================

import Login from "./pages/login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/resetPassword";

// =====================================================
// PATIENT
// =====================================================

import PatientProfilePage from "./pages/patient/PatientProfilePage";
import MedicalHistoryPage from "./pages/patient/MedicalHistoryPage";
import PatientAppointmentsPage from "./pages/patient/PatientAppointmentsPage";

// =====================================================
// APPOINTMENT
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

        {/* =================================================
            AUTHENTICATION
        ================================================= */}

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

        {/* =================================================
            DASHBOARD
        ================================================= */}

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
          element={
            <Navigate
              to="/"
              replace
            />
          }
        />

      </Routes>
    </BrowserRouter>
  );
}

export default App;