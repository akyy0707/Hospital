import { Link, NavLink, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import logo from "../../assets/logo.png";
import NotificationBell from "../Notification/NotificationBell";
function getAuth() {
    const token = localStorage.getItem("token");

    let user = null;

    try {
        user = JSON.parse(localStorage.getItem("user") || "null");
    } catch {
        user = null;
    }

    const role = String(
        user?.role || user?.Role || ""
    ).toUpperCase();

    return {
        token,
        user,
        role,
        isLoggedIn: Boolean(token),
    };
}

export default function Header() {
    const navigate = useNavigate();
    const [auth, setAuth] = useState(getAuth());

    useEffect(() => {
        const refreshAuth = () => {
            setAuth(getAuth());
        };

        window.addEventListener("storage", refreshAuth);
        window.addEventListener("auth-changed", refreshAuth);

        return () => {
            window.removeEventListener("storage", refreshAuth);
            window.removeEventListener("auth-changed", refreshAuth);
        };
    }, []);

    const navClass = ({ isActive }) =>
        `nav-link fw-semibold px-3 ${isActive ? "text-primary" : "text-dark"
        }`;

    // ============================================
    // ĐẶT LỊCH
    // ============================================
    const handleBooking = () => {
        // Chưa đăng nhập
        if (!auth.isLoggedIn) {
            navigate("/login?returnUrl=/appointments/book");
            return;
        }

        // Patient
        if (auth.role === "PATIENT") {
            navigate("/appointments/book");
            return;
        }

        // Doctor/Admin
        navigate("/");
    };

    // ============================================
    // ĐĂNG XUẤT
    // ============================================
    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");

        window.dispatchEvent(new Event("auth-changed"));

        navigate("/");
    };

    return (
        <header className="sticky-top bg-white shadow-sm">

            <nav className="navbar navbar-expand-xl bg-white border-bottom">

                <div className="container-fluid px-4 px-lg-5">

                    {/* =====================================
                        LOGO
                    ===================================== */}
                    <Link
                        to={
                            auth.role === "DOCTOR"
                                ? "/doctor/dashboard"
                                : "/"
                        }
                        className="navbar-brand me-4"
                    >
                        <div className="d-flex align-items-center gap-2">

                            <img
                                src={logo}
                                alt="Bệnh viện HealHub"
                                style={{
                                    height: "64px",
                                    width: "auto",
                                    objectFit: "contain",
                                }}
                            />
                            <Link
                                to="/"
                                className="text-white text-decoration-none fw-semibold px-3 py-3"
                            >
                                UMCers
                            </Link>
                        </div>

                        {/* Bên phải */}
                        <div className="d-flex align-items-center">

                            <Link
                                to="/appointments/book"
                                className="text-white text-decoration-none px-3 fw-semibold"
                            >
                                Đặt lịch khám
                            </Link>

                            <span className="text-white">|</span>

                            <Link
                                to="/"
                                className="text-white text-decoration-none px-3 fw-semibold"
                            >
                                Đấu thầu
                            </Link>

                            <span className="text-white">|</span>

                            <Link
                                to="/"
                                className="text-white text-decoration-none px-3 fw-semibold"
                            >
                                Liên hệ
                            </Link>

                            <NotificationBell />

                            {/* User */}
                            <div className="dropdown">
                                <button
                                    className="btn text-white rounded-0 px-3 py-3 dropdown-toggle"
                                    type="button"
                                    data-bs-toggle="dropdown"
                                    aria-expanded="false"
                                >
                                    <i className="bi bi-person fs-4"></i>
                                </button>

                                <ul className="dropdown-menu dropdown-menu-end shadow">

                                    {!auth.isLoggedIn ? (
                                        <>
                                            <li>
                                                <button
                                                    className="dropdown-item"
                                                    onClick={() => navigate("/login")}
                                                >
                                                    <i className="bi bi-box-arrow-in-right me-2"></i>
                                                    Đăng nhập
                                                </button>
                                            </li>

                                            <li>
                                                <button
                                                    className="dropdown-item"
                                                    onClick={() => navigate("/register")}
                                                >
                                                    <i className="bi bi-person-plus me-2"></i>
                                                    Đăng ký
                                                </button>
                                            </li>
                                        </>
                                    ) : (
                                        <>
                                            <li>
                                                <button
                                                    className="dropdown-item"
                                                    onClick={() =>
                                                        navigate("/patient/profile")
                                                    }
                                                >
                                                    <i className="bi bi-person-circle me-2"></i>
                                                    Thông tin cá nhân
                                                </button>
                                            </li>

                                            <li>
                                                <button
                                                    className="dropdown-item"
                                                    onClick={() =>
                                                        navigate("/dashboard")
                                                    }
                                                >
                                                    <i className="bi bi-key me-2"></i>
                                                    Đổi mật khẩu
                                                </button>
                                            </li>

                                            <li>
                                                <hr className="dropdown-divider" />
                                            </li>

                                            <li>
                                                <button
                                                    className="dropdown-item text-danger"
                                                    onClick={handleLogout}
                                                >
                                                    <i className="bi bi-box-arrow-right me-2"></i>
                                                    Đăng xuất
                                                </button>
                                            </li>
                                        </>
                                    )}

                                </ul>
                            </div>
                            {/* Search */}
                            <button
                                className="btn btn-info text-white rounded-0 px-3 py-3"
                                type="button"
                            >
                                <i className="bi bi-search fs-4"></i>
                            </button>

                        </div>
                    </Link>

                    {/* =====================================
                        MOBILE BUTTON
                    ===================================== */}
                    <button
                        className="navbar-toggler"
                        type="button"
                        data-bs-toggle="collapse"
                        data-bs-target="#healHubNavbar"
                        aria-controls="healHubNavbar"
                        aria-expanded="false"
                        aria-label="Toggle navigation"
                    >
                        <span className="navbar-toggler-icon"></span>
                    </button>

                    {/* =====================================
                        MENU
                    ===================================== */}
                    <div
                        className="collapse navbar-collapse"
                        id="healHubNavbar"
                    >

                        <ul className="navbar-nav align-items-xl-center">

                            {/* PUBLIC */}

                            <li className="nav-item">
                                <NavLink
                                    to="/"
                                    className={navClass}
                                >
                                    Trang chủ
                                </NavLink>
                            </li>

                            <li className="nav-item">
                                <NavLink
                                    to="/departments"
                                    className={navClass}
                                >
                                    Chuyên khoa
                                </NavLink>
                            </li>

                            <li className="nav-item">
                                <NavLink
                                    to="/doctors"
                                    className={navClass}
                                >
                                    Bác sĩ
                                </NavLink>
                            </li>

                            {/* =================================
                                PATIENT
                            ================================= */}

                            {auth.role === "PATIENT" && (
                                <>
                                    <li className="nav-item">
                                        <NavLink
                                            to="/appointments/book"
                                            className={navClass}
                                        >
                                            Đặt lịch
                                        </NavLink>
                                    </li>

                                    <li className="nav-item">
                                        <NavLink
                                            to="/patient/appointments"
                                            className={navClass}
                                        >
                                            Lịch hẹn
                                        </NavLink>
                                    </li>

                                    <li className="nav-item">
                                        <NavLink
                                            to="/patient/medical-history"
                                            className={navClass}
                                        >
                                            Hồ sơ bệnh án
                                        </NavLink>
                                    </li>
                                </>
                            )}

                            {/* =================================
                                DOCTOR
                            ================================= */}

                            {auth.role === "DOCTOR" && (
                                <>
                                    <li className="nav-item">
                                        <NavLink
                                            to="/doctor-schedules"
                                            className={navClass}
                                        >
                                            Lịch làm việc
                                        </NavLink>
                                    </li>

                                    <li className="nav-item">
                                        <NavLink
                                            to="/doctor/appointments"
                                            className={navClass}
                                        >
                                            Lịch hẹn
                                        </NavLink>
                                    </li>
                                </>
                            )}

                            {/* PUBLIC */}

                            <li className="nav-item">
                                <NavLink
                                    to="/news"
                                    className={navClass}
                                >
                                    Tin tức
                                </NavLink>
                            </li>

                            <li className="nav-item">
                                <NavLink
                                    to="/health-articles"
                                    className={navClass}
                                >
                                    Sức khỏe
                                </NavLink>
                            </li>

                        </ul>

                        {/* =====================================
                            RIGHT SIDE
                        ===================================== */}

                        <div className="ms-auto d-flex align-items-center">

                            {/* ĐẶT LỊCH */}
                            <button
                                type="button"
                                className="btn btn-primary fw-semibold px-4 me-2"
                                onClick={handleBooking}
                            >
                                <i className="bi bi-calendar-check me-2"></i>

                                Đặt lịch khám
                            </button>

                            {/* ACCOUNT */}
                            <div className="dropdown">

                                <button
                                    type="button"
                                    className="btn btn-outline-primary rounded-circle d-flex align-items-center justify-content-center"
                                    style={{
                                        width: "44px",
                                        height: "44px",
                                    }}
                                    data-bs-toggle="dropdown"
                                    aria-expanded="false"
                                >
                                    <i className="bi bi-person fs-5"></i>
                                </button>

                                <ul className="dropdown-menu dropdown-menu-end shadow">

                                    {/* =================================
                                        GUEST
                                    ================================= */}

                                    {!auth.isLoggedIn && (
                                        <>
                                            <li>
                                                <Link
                                                    className="dropdown-item"
                                                    to="/login"
                                                >
                                                    <i className="bi bi-box-arrow-in-right me-2"></i>
                                                    Đăng nhập
                                                </Link>
                                            </li>

                                            <li>
                                                <Link
                                                    className="dropdown-item"
                                                    to="/register"
                                                >
                                                    <i className="bi bi-person-plus me-2"></i>
                                                    Đăng ký bệnh nhân
                                                </Link>
                                            </li>
                                        </>
                                    )}

                                    {/* =================================
                                        LOGGED IN
                                    ================================= */}

                                    {auth.isLoggedIn && (
                                        <>
                                            <li>
                                                <span className="dropdown-item-text fw-semibold">
                                                    <i className="bi bi-person-circle me-2"></i>

                                                    {auth.user?.fullName ||
                                                        auth.user?.FullName ||
                                                        auth.user?.name ||
                                                        "Tài khoản"}
                                                </span>
                                            </li>

                                            <li>
                                                <hr className="dropdown-divider" />
                                            </li>

                                            {/* PATIENT */}
                                            {auth.role === "PATIENT" && (
                                                <>
                                                    <li>
                                                        <Link
                                                            className="dropdown-item"
                                                            to="/patient/profile"
                                                        >
                                                            <i className="bi bi-person me-2"></i>
                                                            Thông tin cá nhân
                                                        </Link>
                                                    </li>

                                                    <li>
                                                        <Link
                                                            className="dropdown-item"
                                                            to="/patient/appointments"
                                                        >
                                                            <i className="bi bi-calendar-check me-2"></i>
                                                            Lịch hẹn của tôi
                                                        </Link>
                                                    </li>

                                                    <li>
                                                        <Link
                                                            className="dropdown-item"
                                                            to="/patient/medical-history"
                                                        >
                                                            <i className="bi bi-file-medical me-2"></i>
                                                            Hồ sơ bệnh án
                                                        </Link>
                                                    </li>
                                                </>
                                            )}

                                            {/* DOCTOR */}
                                            {auth.role === "DOCTOR" && (
                                                <>
                                                    <li>
                                                        <Link
                                                            className="dropdown-item"
                                                            to="/doctor/dashboard"
                                                        >
                                                            <i className="bi bi-speedometer2 me-2"></i>
                                                            Dashboard bác sĩ
                                                        </Link>
                                                    </li>

                                                    <li>
                                                        <Link
                                                            className="dropdown-item"
                                                            to="/doctor-schedules"
                                                        >
                                                            <i className="bi bi-calendar-week me-2"></i>
                                                            Lịch làm việc
                                                        </Link>
                                                    </li>

                                                    <li>
                                                        <Link
                                                            className="dropdown-item"
                                                            to="/doctor/appointments"
                                                        >
                                                            <i className="bi bi-calendar-check me-2"></i>
                                                            Lịch hẹn
                                                        </Link>
                                                    </li>
                                                </>
                                            )}

                                            <li>
                                                <hr className="dropdown-divider" />
                                            </li>

                                            <li>
                                                <button
                                                    type="button"
                                                    className="dropdown-item text-danger"
                                                    onClick={handleLogout}
                                                >
                                                    <i className="bi bi-box-arrow-right me-2"></i>
                                                    Đăng xuất
                                                </button>
                                            </li>
                                        </>
                                    )}

                                </ul>

                            </div>

                        </div>

                    </div>
                </div>
            </nav>
        </header>
    );
}