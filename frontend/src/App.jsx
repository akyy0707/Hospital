import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

// =========================
// Layout
// =========================
import MainLayout from "./layouts/MainLayout";
import PatientLayout from "./layouts/PatientLayout";

// =========================
// Pages
// =========================
import Welcome from "./pages/Welcome";
import Dashboard from "./pages/Dashboard";

import LabResults from "./pages/LabResults";
import ImagingResults from "./pages/ImagingResults";
import HealthArticles from "./pages/HealthArticles";
import News from "./pages/News";

// =========================
// Authentication
// =========================
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/resetPassword";

// =========================
// Patient
// =========================
import PatientProfilePage from "./pages/patient/PatientProfilePage";
import MedicalHistoryPage from "./pages/patient/MedicalHistoryPage";
import PatientAppointmentsPage from "./pages/patient/PatientAppointmentsPage";

// =========================
// Appointment
// =========================
import DoctorSearchPage from "./pages/appointment/DoctorSearchPage";
import BookAppointmentPage from "./pages/appointment/BookAppointmentPage";
import AppointmentDetailPage from "./pages/appointment/AppointmentDetailPage";

// =========================
// Doctor + Department + Schedule
// =========================
import Departments from "./pages/departments/Departments";
import DepartmentDetail from "./pages/departments/DepartmentDetail";

import Doctors from "./pages/doctors/Doctors";
import DoctorDetail from "./pages/doctors/DoctorDetail";

import DoctorSchedules from "./pages/schedules/DoctorSchedules";

function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* =========================
            PUBLIC
        ========================= */}
        <Route
          path="/"
          element={<Welcome />}
        />

        {/* =========================
            AUTHENTICATION
        ========================= */}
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

        {/* =========================
            DASHBOARD
        ========================= */}
        <Route
          path="/dashboard"
          element={
            <MainLayout>
              <Dashboard />
            </MainLayout>
          }
        />

        {/* =========================
            OTHER MODULES
        ========================= */}
        <Route
          path="/lab-results"
          element={<LabResults />}
        />

        <Route
          path="/imaging-results"
          element={<ImagingResults />}
        />

        <Route
          path="/news"
          element={<News />}
        />

        <Route
          path="/health-articles"
          element={<HealthArticles />}
        />

        {/* =========================
            PATIENT MODULE
        ========================= */}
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

          {/* =========================
              APPOINTMENT MODULE
          ========================= */}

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

        {/* =========================
            DEPARTMENT MODULE
        ========================= */}

        {/* Department list */}
        <Route
          path="/departments"
          element={<Departments />}
        />

        {/* Department detail */}
        <Route
          path="/departments/:id"
          element={<DepartmentDetail />}
        />

        {/* =========================
            DOCTOR MODULE
        ========================= */}

        {/* Doctor list */}
        <Route
          path="/doctors"
          element={<Doctors />}
        />

        {/* Doctor detail */}
        <Route
          path="/doctors/:id"
          element={<DoctorDetail />}
        />

        {/* =========================
            DOCTOR SCHEDULE MODULE
        ========================= */}

        <Route
          path="/doctor-schedules"
          element={<DoctorSchedules />}
        />

        {/* =========================
            404
        ========================= */}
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