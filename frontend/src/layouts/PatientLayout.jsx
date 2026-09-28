import { Outlet } from "react-router-dom";

import HeaderPatient from "../components/layout/HeaderPatient";
import Footer from "../components/layout/Footer";

export default function PatientLayout() {
    return (
        <div className="d-flex flex-column min-vh-100">

            <HeaderPatient />

            <main className="flex-grow-1">
                <Outlet />
            </main>

            <Footer />

        </div>
    );
}