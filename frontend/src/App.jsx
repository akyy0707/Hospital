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
<<<<<<< HEAD

// Patient
import PatientProfilePage from "./pages/patient/PatientProfilePage";
import MedicalHistoryPage from "./pages/patient/MedicalHistoryPage";
import PatientAppointmentsPage from "./pages/patient/PatientAppointmentsPage";

// Appointment
import DoctorSearchPage from "./pages/appointment/DoctorSearchPage";
import BookAppointmentPage from "./pages/appointment/BookAppointmentPage";
import AppointmentDetailPage from "./pages/appointment/AppointmentDetailPage";
=======
import MainLayout from "./layouts/MainLayout";
import Welcome from "./pages/Welcome";
import Dashboard from "./pages/Dashboard";
import MedicineManagement from "./pages/MedicineManagement";
import PatientMedicalHistory from "./pages/PatientMedicalHistory";
import MedicalRecord from "./pages/MedicalRecord";

import Login from "./pages/login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/resetPassword";
>>>>>>> 1b1c8fb5f29c12497015ed7cf4c4fd09f82eea58

function App() {
  const mockApi = {
    medicines: [
      { medicineId: 1, medicineCode: 'TH001', medicineName: 'Paracetamol 500mg', unit: 'Viên', price: 1500, isActive: true, description: 'Giảm đau, hạ sốt' },
      { medicineId: 2, medicineCode: 'TH002', medicineName: 'Amoxicillin 250mg', unit: 'Viên', price: 3000, isActive: true, description: 'Kháng sinh' },
      { medicineId: 3, medicineCode: 'TH003', medicineName: 'Vitamin C', unit: 'Vỉ', price: 15000, isActive: false, description: 'Tăng sức đề kháng' }
    ],
    createMedicine: (data) => console.log('Thêm thuốc:', data),
    updateMedicine: (id, data) => console.log('Sửa thuốc:', id, data),
    deleteMedicine: (id) => ({ softDeleted: true })
  };

  const mockNotify = (type, message) => {
    alert(`[${type.toUpperCase()}] ${message}`);
  };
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

<<<<<<< HEAD
        <Route
          path="/login"
          element={<Login />}
        />
=======
      </Routes>
<<<<<<< HEAD
=======
>>>>>>> 7e1907630791d73623fecec2eb76f872e7aece25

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
          path="/medicine-management"
          element={
            <MainLayout>
              {/* Truyền api và notify vào đây */}
              <MedicineManagement api={mockApi} notify={mockNotify} />
            </MainLayout>
          }
        />
        <Route
          path="/medical-history"
          element={
            <MainLayout>
              <PatientMedicalHistory />
            </MainLayout>
          }
        />
        <Route
          path="/medical-record"
          element={
            <MainLayout>
              <MedicalRecord />
            </MainLayout>
          }
        />

      </Routes>
>>>>>>> 1b1c8fb5f29c12497015ed7cf4c4fd09f82eea58
    </BrowserRouter>
  );
}

export default App;