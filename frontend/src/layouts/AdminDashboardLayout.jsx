import { useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";

import AdminSidebar from "../components/admin/AdminSidebar";
import AdminHeader from "../components/admin/AdminHeader";

import "../styles/admin/admin-layout.css";
import "../styles/admin/admin-content-form.css";

function AdminDashboardLayout({ children }) {
    const [isSidebarOpen, setIsSidebarOpen] =
        useState(false);

    const location = useLocation();
    const navigate = useNavigate();

    const handleNavigate = (path) => {
        navigate(path);
        setIsSidebarOpen(false);
    };

    return (
        <div className="admin-layout">
            <AdminSidebar
                isOpen={isSidebarOpen}
                onClose={() => setIsSidebarOpen(false)}
                activePath={location.pathname}
                onNavigate={handleNavigate}
            />

            <div className="admin-main">
                <AdminHeader
                    onMenuClick={() =>
                        setIsSidebarOpen(true)
                    }
                />

                <main className="admin-content">
                    {children ?? <Outlet />}
                </main>
            </div>
        </div>
    );
}

export default AdminDashboardLayout;