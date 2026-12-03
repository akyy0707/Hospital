import { Link, NavLink, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { CalendarCheck, ChevronDown, FileHeart, LogIn, Search, UserPlus, UserRound } from "lucide-react";
import logo from "../../assets/logo.png";
import NotificationBell from "../Notification/NotificationBell";
import api from "../../services/api";
import { resolveAvatarUrl, updateStoredUser } from "../../utils/avatar";
import "../../styles/header-account.css";

function getRoleLabel(role) {
    return {
        ADMIN: "Quản trị viên",
        DOCTOR: "Bác sĩ",
        PHARMACIST: "Dược sĩ",
        CASHIER: "Thu ngân",
        RECEPTIONIST: "Lễ tân",
        NURSE: "Điều dưỡng",
        TECHNICIAN: "Kỹ thuật viên",
        ACCOUNTANT: "Kế toán trưởng",
        HR_MANAGER: "Trưởng phòng nhân sự",
        PATIENT: "Bệnh nhân",
    }[role] || "Tài khoản HealHub";
}

function getInitials(name) {
    return name
        .trim()
        .split(/\s+/)
        .slice(-2)
        .map((part) => part[0])
        .join("")
        .toUpperCase() || "U";
}

function UserAvatar({ user, className }) {
    const name = user?.fullName || user?.FullName || user?.username || "User";
    const src = resolveAvatarUrl(user?.avatarUrl || user?.AvatarUrl);
    const [failedSrc, setFailedSrc] = useState("");

    if (src && failedSrc !== src) {
        return (
            <span className={`${className} has-image`} aria-hidden="true">
                <img src={src} alt="" onError={() => setFailedSrc(src)} />
            </span>
        );
    }

    return (
        <span className={className} aria-hidden="true">
            {getInitials(name)}
        </span>
    );
}

function getStoredUser() {
    try {
        return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
        return null;
    }
}

function getAuth() {
    const token = localStorage.getItem("token");
    const user = getStoredUser();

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

    // Lấy avatar mới nhất (cả với phiên đăng nhập cũ chưa lưu avatarUrl).
    useEffect(() => {
        if (!auth.token) return undefined;

        let active = true;
        api.get("/User/me", { skipAuthRedirect: true })
            .then((response) => {
                if (!active) return;
                const data = response.data?.data || response.data;
                if (!data) return;
                updateStoredUser({
                    avatarUrl: data.avatarUrl || data.AvatarUrl || null,
                    fullName: data.fullName || data.FullName || undefined,
                });
            })
            .catch(() => {
                // Bỏ qua: Header vẫn hiển thị chữ viết tắt.
            });

        return () => {
            active = false;
        };
    }, [auth.token]);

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
        `nav-link healhub-nav-link ${isActive ? "is-active" : ""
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
        <header className="healhub-header sticky-top">

            <nav className="navbar navbar-expand-xxl healhub-navbar">

                <div className="container-fluid healhub-container">

                    <Link
                        to={
                            auth.role === "DOCTOR"
                                ? "/doctor"
                                : "/"
                        }
                        className="navbar-brand healhub-brand"
                    >
                        <img
                            src={logo}
                            alt="Bệnh viện HealHub"
                            className="healhub-logo"
                        />
                    </Link>

                    <div
                        className="collapse navbar-collapse"
                        id="healHubNavbar"
                    >

                        <ul className="navbar-nav healhub-nav">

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
                                    <li className="nav-item">
                                        <NavLink
                                            to="/patient/encounters"
                                            className={navClass}
                                        >
                                            Lượt khám
                                        </NavLink>
                                    </li>
                                    <li className="nav-item">
                                        <NavLink
                                            to="/patient/invoices"
                                            className={navClass}
                                        >
                                            Hóa đơn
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

                    </div>

                    <div className="d-flex align-items-center gap-2 header-actions">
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

                        <button
                            type="button"
                            className="btn btn-primary fw-semibold booking-cta"
                            onClick={handleBooking}
                        >
                            <i className="bi bi-calendar-check me-2"></i>
                            Đặt lịch khám
                        </button>

                        <div className="dropdown account-dropdown">
                            <button
                                type="button"
                                className="account-trigger"
                                data-bs-toggle="dropdown"
                                aria-expanded="false"
                                aria-label={auth.isLoggedIn ? "Mở menu tài khoản" : "Đăng nhập hoặc đăng ký"}
                                title={auth.isLoggedIn ? "Tài khoản" : "Đăng nhập / Đăng ký"}
                            >
                                {auth.isLoggedIn ? (
                                    <UserAvatar user={auth.user} className="account-trigger-avatar" />
                                ) : (
                                    <span className="account-trigger-avatar" aria-hidden="true">
                                        <UserRound size={19} />
                                    </span>
                                )}
                                <span className="account-trigger-label">
                                    {auth.isLoggedIn
                                        ? auth.user?.fullName || auth.user?.FullName || "Tài khoản"
                                        : "Tài khoản"}
                                </span>
                                <ChevronDown size={15} aria-hidden="true" />
                            </button>

                            <ul className={`dropdown-menu dropdown-menu-end account-menu ${!auth.isLoggedIn ? "account-menu-guest" : ""}`}>
                                {!auth.isLoggedIn && (
                                    <>
                                        <li className="account-guest-hero">
                                            <span className="account-guest-icon">
                                                <UserRound size={24} aria-hidden="true" />
                                            </span>
                                            <strong>Chào mừng bạn đến HealHub</strong>
                                            <small>Đăng nhập để quản lý lịch khám và hồ sơ sức khỏe của bạn.</small>
                                        </li>
                                        <li className="account-guest-actions">
                                            <Link className="account-guest-btn account-guest-btn--primary" to="/login">
                                                <LogIn size={18} aria-hidden="true" />
                                                Đăng nhập
                                            </Link>
                                            <Link className="account-guest-btn account-guest-btn--outline" to="/register">
                                                <UserPlus size={18} aria-hidden="true" />
                                                Tạo tài khoản
                                            </Link>
                                        </li>
                                        <li className="account-guest-benefits">
                                            <span><CalendarCheck size={16} aria-hidden="true" /> Đặt lịch khám trực tuyến</span>
                                            <span><FileHeart size={16} aria-hidden="true" /> Xem bệnh án và kết quả</span>
                                        </li>
                                    </>
                                )}

                                {auth.isLoggedIn && (
                                    <>
                                            <li className="account-menu-heading account-menu-profile">
                                                <UserAvatar user={auth.user} className="account-menu-avatar account-menu-avatar--initials" />
                                                <span className="account-menu-user-meta">
                                                    <strong>
                                                        {auth.user?.fullName ||
                                                            auth.user?.FullName ||
                                                            auth.user?.name ||
                                                            "Tài khoản"}
                                                    </strong>
                                                    <small>{auth.user?.email || auth.user?.Email || auth.user?.username || ""}</small>
                                                    <span className="account-menu-role">{getRoleLabel(auth.role)}</span>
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
                                                    <li>
                                                        <Link
                                                            className="dropdown-item"
                                                            to="/patient/invoices"
                                                        >
                                                            <i className="bi bi-receipt me-2"></i>
                                                            Hóa đơn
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

                                            {auth.role === "ADMIN" && (
                                                <>
                                                    <li>
                                                        <Link className="dropdown-item account-menu-link" to="/admin">
                                                            <i className="bi bi-speedometer2 me-2"></i>
                                                            Trang quản trị
                                                        </Link>
                                                    </li>
                                                    <li>
                                                        <Link className="dropdown-item account-menu-link" to="/admin/users">
                                                            <i className="bi bi-people me-2"></i>
                                                            Quản lý người dùng
                                                        </Link>
                                                    </li>
                                                </>
                                            )}

                                            {auth.role === "PHARMACIST" && (
                                                <li>
                                                    <Link className="dropdown-item account-menu-link" to="/pharmacy">
                                                        <i className="bi bi-capsule me-2"></i>
                                                        Khu vực dược sĩ
                                                    </Link>
                                                </li>
                                            )}

                                            {auth.role === "RECEPTIONIST" && (
                                                <li>
                                                    <Link className="dropdown-item account-menu-link" to="/reception">
                                                        <i className="bi bi-person-badge me-2"></i>
                                                        Khu vực lễ tân
                                                    </Link>
                                                </li>
                                            )}
                                            {auth.role === "NURSE" && (
                                                <li>
                                                    <Link className="dropdown-item account-menu-link" to="/nurse">
                                                        <i className="bi bi-heart-pulse me-2"></i>
                                                        Khu vực điều dưỡng
                                                    </Link>
                                                </li>
                                            )}
                                            {auth.role === "TECHNICIAN" && (
                                                <li>
                                                    <Link className="dropdown-item account-menu-link" to="/technician">
                                                        <i className="bi bi-clipboard2-pulse me-2"></i>
                                                        Khu vực kỹ thuật viên
                                                    </Link>
                                                </li>
                                            )}
                                            {auth.role === "ACCOUNTANT" && (
                                                <li>
                                                    <Link className="dropdown-item account-menu-link" to="/accounting">
                                                        <i className="bi bi-graph-up me-2"></i>
                                                        Báo cáo kế toán
                                                    </Link>
                                                </li>
                                            )}
                                            {auth.role === "HR_MANAGER" && (
                                                <li>
                                                    <Link className="dropdown-item account-menu-link" to="/hr">
                                                        <i className="bi bi-people me-2"></i>
                                                        Quản lý nhân sự
                                                    </Link>
                                                </li>
                                            )}
                                            {auth.role === "CASHIER" && (
                                                <li>
                                                    <Link className="dropdown-item account-menu-link" to="/cashier">
                                                        <i className="bi bi-receipt me-2"></i>
                                                        Khu vực thu ngân
                                                    </Link>
                                                </li>
                                            )}

                                            <li>
                                                <hr className="dropdown-divider" />
                                            </li>

                                            <li>
                                                <button
                                                    type="button"
                                                    className="dropdown-item account-menu-logout"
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

                    <button
                        className="navbar-toggler healhub-toggler"
                        type="button"
                        data-bs-toggle="collapse"
                        data-bs-target="#healHubNavbar"
                        aria-controls="healHubNavbar"
                        aria-expanded="false"
                        aria-label="Mở menu điều hướng"
                    >
                        <span className="navbar-toggler-icon"></span>
                    </button>
                </div>
            </nav>
        </header>
    );
}