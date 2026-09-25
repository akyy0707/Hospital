
import { BrowserRouter, Routes, Route } from "react-router-dom";

import LabResults from "./pages/LabResults";
import ImagingResults from "./pages/ImagingResults";
import HealthArticles from "./pages/HealthArticles";
import News from "./pages/News";
import MainLayout from "./layouts/MainLayout";
import Welcome from "./pages/Welcome";
import Dashboard from "./pages/Dashboard";

import Login from "./pages/login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/resetPassword";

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
        <Route
          path="/dashboard"
          element={
            <MainLayout>
              <Dashboard />
            </MainLayout>
          }
        />

        {/* Xét nghiệm */}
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
      </Routes>
    </BrowserRouter>
  );
}

export default App;