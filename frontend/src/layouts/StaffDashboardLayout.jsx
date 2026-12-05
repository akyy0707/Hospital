import {
    ClipboardCheck,
    LogOut,
    Stethoscope,
} from "lucide-react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import NotificationBell from "../components/Notification/NotificationBell";
import "../styles/doctor-workspace.css";

function getUserName() {
    try {
        return JSON.parse(localStorage.getItem("user") || "null")?.fullName || "Nhân viên";
    } catch {
        return "Nhân viên";
    }
}

export default function StaffDashboardLayout({
    roleLabel,
    workspaceTitle,
    workspaceDescription,
    navigation,
    children,
}) {
    const navigate = useNavigate();
    const userName = getUserName();

    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        window.dispatchEvent(new Event("auth-changed"));
        navigate("/login", { replace: true });
    };

    return (
        <div className="doctor-workspace">
            <header className="doctor-topbar">
                <div className="doctor-topbar-inner">
                    <Link to={navigation[0]?.path || "/dashboard"} className="doctor-brand">
                        <span className="doctor-brand-mark"><Stethoscope size={21} /></span>
                        <span className="doctor-brand-copy">
                            <strong>HealHub</strong>
                            <small>{roleLabel}</small>
                        </span>
                    </Link>

                    <div className="doctor-topbar-actions">
                        <NotificationBell />
                        <div className="doctor-topbar-user">
                            <span className="doctor-avatar" aria-hidden="true">
                                {userName.trim().charAt(0).toUpperCase()}
                            </span>
                            <span className="doctor-topbar-user-copy">
                                <small>Đang đăng nhập</small>
                                <strong>{userName}</strong>
                            </span>
                        </div>
                        <button
                            type="button"
                            className="doctor-logout-button"
                            onClick={handleLogout}
                        >
                            <LogOut size={16} aria-hidden="true" />
                            <span className="doctor-logout-label">Đăng xuất</span>
                        </button>
                    </div>
                </div>
            </header>

            <div className="doctor-page-container">
                <aside className="doctor-sidebar">
                    <div className="doctor-sidebar-heading">
                        <span className="doctor-sidebar-kicker">KHÔNG GIAN LÀM VIỆC</span>
                        <strong>{workspaceTitle}</strong>
                        <span>{workspaceDescription}</span>
                    </div>
                    <nav className="doctor-nav" aria-label="Điều hướng nhân viên">
                        {navigation.map(({ label, path, icon: Icon, end }) => (
                            <NavLink
                                key={path}
                                to={path}
                                end={end}
                                className={({ isActive }) =>
                                    `doctor-nav-link ${isActive ? "is-active" : ""}`
                                }
                            >
                                <Icon size={18} />
                                <span>{label}</span>
                            </NavLink>
                        ))}
                    </nav>
                    <div className="doctor-sidebar-note">
                        <span className="doctor-sidebar-note-icon"><ClipboardCheck size={17} /></span>
                        <span><strong>Quy trình an toàn</strong><small>Thông tin được bảo mật theo quyền truy cập.</small></span>
                    </div>
                </aside>

                <main className="doctor-main">
                    {children ?? <Outlet />}
                </main>
            </div>
        </div>
    );
}
