import { Link, NavLink, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { LogIn, Search, UserPlus, UserRound } from "lucide-react";
import logo from "../../assets/logo.png";
import NotificationBell from "../Notification/NotificationBell";
import "../../styles/header-account.css";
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
    const [searchOpen, setSearchOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");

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

    const handleSearchSubmit = (event) => {
        event.preventDefault();
        const query = searchQuery.trim();
        navigate(query ? `/doctors?search=${encodeURIComponent(query)}` : "/doctors");
        setSearchOpen(false);
    };

    return (
        <header className="sticky-top bg-white shadow-sm">

            <nav className="navbar navbar-expand-xl bg-white border-bottom">

                <div className="container-fluid px-4 px-lg-5">

                    <Link
                        to={
                            auth.role === "DOCTOR"
                                ? "/doctor"
                                : "/"
                        }
                        className="navbar-brand me-4"
                    >
                        <img
                            src={logo}
                            alt="Bệnh viện HealHub"
                            style={{ height: "64px", width: "auto", objectFit: "contain" }}
                        />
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
                                            to="/doctor/schedules"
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

                        <div className="ms-auto d-flex align-items-center gap-2 header-actions">

                            {auth.isLoggedIn && <NotificationBell />}

                            {searchOpen ? (
                                <form className="header-search-form" onSubmit={handleSearchSubmit}>
                                    <input
                                        type="search"
                                        className="form-control"
                                        placeholder="Tìm bác sĩ, chuyên khoa..."
                                        aria-label="Tìm bác sĩ hoặc chuyên khoa"
                                        value={searchQuery}
                                        onChange={(event) => setSearchQuery(event.target.value)}
                                        autoFocus
                                    />
                                    <button className="header-icon-button" type="submit" aria-label="Tìm kiếm">
                                        <Search size={19} />
                                    </button>
                                </form>
                            ) : (
                                <button
                                    type="button"
                                    className="header-icon-button"
                                    onClick={() => setSearchOpen(true)}
                                    aria-label="Mở tìm kiếm"
                                    title="Tìm kiếm"
                                >
                                    <Search size={20} />
                                </button>
                            )}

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
                                    className="header-icon-button"
                                    data-bs-toggle="dropdown"
                                    aria-expanded="false"
                                    aria-label={auth.isLoggedIn ? "Mở menu tài khoản" : "Đăng nhập hoặc đăng ký"}
                                    title={auth.isLoggedIn ? "Tài khoản" : "Đăng nhập / Đăng ký"}
                                >
                                    <UserRound size={20} aria-hidden="true" />
                                </button>

                                <ul className={`dropdown-menu dropdown-menu-end account-menu ${!auth.isLoggedIn ? "account-menu-guest" : ""}`}>

                                    {/* =================================
                                        GUEST
                                    ================================= */}

                                    {!auth.isLoggedIn && (
                                        <>
                                            <li className="account-menu-heading">
                                                <span className="account-menu-avatar">
                                                    <UserRound size={22} aria-hidden="true" />
                                                </span>
                                                <span>
                                                    <strong>Chào mừng bạn</strong>
                                                    <small>Truy cập tài khoản HealHub</small>
                                                </span>
                                            </li>

                                            <li className="account-menu-actions">
                                                <Link
                                                    className="btn account-menu-login"
                                                    to="/login"
                                                >
                                                    <LogIn size={17} aria-hidden="true" />
                                                    Đăng nhập
                                                </Link>
                                                <Link
                                                    className="btn account-menu-register"
                                                    to="/register"
                                                >
                                                    <UserPlus size={17} aria-hidden="true" />
                                                    Đăng ký
                                                </Link>
                                            </li>

                                            <li className="account-menu-caption">
                                                Tạo tài khoản bệnh nhân để đặt lịch khám trực tuyến.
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
                                                            to="/doctor"
                                                        >
                                                            <i className="bi bi-speedometer2 me-2"></i>
                                                            Dashboard bác sĩ
                                                        </Link>
                                                    </li>

                                                    <li>
                                                        <Link
                                                            className="dropdown-item"
                                                            to="/doctor/schedules"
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