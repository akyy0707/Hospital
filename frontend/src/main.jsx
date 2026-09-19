import React from "react";
import ReactDOM from "react-dom/client";

import App from "./App";

import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap-icons/font/bootstrap-icons.css";
<<<<<<< HEAD
import { AuthProvider } from "./context/AuthContext";

=======
import "bootstrap/dist/js/bootstrap.bundle.min.js";
>>>>>>> 05bf637feaa96ee4480fdee5dc9485212ff11f1d
ReactDOM.createRoot(
    document.getElementById("root")
).render(
    <React.StrictMode>
        <AuthProvider>
            <App />
        </AuthProvider>
    </React.StrictMode>
);