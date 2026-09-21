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
          element={<Dashboard />}
        />

<<<<<<< HEAD
        <Route
          path="/login"
          element={<Login />}
        />
=======
      </Routes>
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

      </Routes>
    </BrowserRouter>

    
  );
}

export default App;