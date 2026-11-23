import {
    CalendarDays,
    ClipboardCheck,
    ClipboardList,
    ScanLine,
    LayoutDashboard,
    LogOut,
    Stethoscope,
    UserRound,
    Users,
} from "lucide-react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";

const navigation = [
    { label: "Tổng quan", path: "/doctor", icon: LayoutDashboard, end: true },
    { label: "Hồ sơ bác sĩ", path: "/doctor/profile", icon: UserRound },
    { label: "Lịch làm việc", path: "/doctor/schedules", icon: CalendarDays },
    { label: "Lịch hẹn", path: "/doctor/appointments", icon: ClipboardList },
    { label: "Lượt khám", path: "/doctor/encounters", icon: ClipboardCheck },
    { label: "Bệnh nhân", path: "/doctor/patients", icon: Users },
    { label: "Quét QR khám", path: "/doctor/scan-qr", icon: ScanLine },
];

function getDoctorName() {
    try {
        return JSON.parse(localStorage.getItem("user") || "null")?.fullName || "Bác sĩ";
    } catch {
        return "Bác sĩ";
    }
}

export default function DoctorDashboardLayout() {
    const navigate = useNavigate();

    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        window.dispatchEvent(new Event("auth-changed"));
        navigate("/login", { replace: true });
    };

    return (
        <div className="min-vh-100 bg-light">
            <header className="bg-white border-bottom sticky-top">
                <div className="container-fluid px-3 px-lg-4 py-3 d-flex align-items-center justify-content-between">
                    <Link to="/doctor" className="text-decoration-none text-dark d-flex align-items-center gap-2">
                        <Stethoscope className="text-primary" size={24} />
                        <span className="fw-bold">HealHub · Bác sĩ</span>
                    </Link>
                    <div className="d-flex align-items-center gap-3">
                        <span className="text-secondary d-none d-sm-inline">{getDoctorName()}</span>
                        <button
                            type="button"
                            className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-2"
                            onClick={handleLogout}
                        >
                            <LogOut size={16} />
                            <span>Đăng xuất</span>
                        </button>
                    </div>
                </div>
            </header>

            <div className="container-fluid px-3 px-lg-4 py-4">
                <div className="row g-4">
                    <aside className="col-12 col-lg-2">
                        <nav className="nav nav-pills flex-row flex-lg-column gap-1 bg-white border rounded p-2">
                            {navigation.map(({ label, path, icon: Icon, end }) => (
                                <NavLink
                                    key={path}
                                    to={path}
                                    end={end}
                                    className={({ isActive }) =>
                                        `nav-link d-flex align-items-center gap-2 ${isActive ? "active" : "text-dark"}`
                                    }
                                >
                                    <Icon size={18} />
                                    <span>{label}</span>
                                </NavLink>
                            ))}
                        </nav>
                    </aside>

                    <main className="col-12 col-lg-10">
                        <Outlet />
                    </main>
                </div>
            </div>
        </div>
    );
}