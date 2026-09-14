import { BrowserRouter, Routes, Route } from "react-router-dom";

import LabResults from "./pages/LabResults";
import ImagingResults from "./pages/ImagingResults";
import HealthArticles from "./pages/HealthArticles";
import News from "./pages/News";

function App() {
    return (
        <BrowserRouter>
            <Routes>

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

            </Routes>
        </BrowserRouter>
    );
}

export default App;