import { BrowserRouter, Routes, Route } from "react-router-dom";

import LabResults from "./pages/LabResults";
import ImagingResults from "./pages/ImagingResults";
import HealthArticles from "./pages/HealthArticles";
import News from "./pages/News";
import MainLayout from "./layouts/MainLayout";
import Welcome from "./pages/Welcome";
import Dashboard from "./pages/Dashboard";
import MedicineManagement from "./pages/MedicineManagement";
import PatientMedicalHistory from "./pages/PatientMedicalHistory";
import MedicalRecord from "./pages/MedicalRecord";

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

        <Route
          path="*"
          element={<LabResults />}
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
    </BrowserRouter>
  );
}

export default App;