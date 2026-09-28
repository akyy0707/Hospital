import { Link, NavLink } from "react-router-dom";
import logo from "../../assets/logo.png";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import NotificationBell from "../../components/Notification/NotificationBell";

export default function Header() {
    const navClass = ({ isActive }) =>
        `nav-link fw-semibold px-3 ${isActive ? "text-primary" : "text-dark"
        }`;

    const navigate = useNavigate();

    const [isLoggedIn, setIsLoggedIn] = useState(
        !!localStorage.getItem("token")
    );

    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");

        setIsLoggedIn(false);

        navigate("/");
    };

    return (
        <header className="sticky-top bg-white">

            {/* ================= TOP BAR ================= */}
            <div
                className="bg-primary text-white"
                style={{ borderTop: "5px solid #6f42c1" }}
            >
                <div className="container-fluid px-5">
                    <div className="d-flex justify-content-between align-items-center">

                        {/* Bên trái */}
                        <div className="d-flex align-items-center">
                            <Link
                                to="/"
                                className="text-white text-decoration-none fw-bold px-3 py-3"
                            >
                                Người bệnh & Cộng đồng
                            </Link>

                            <Link
                                to="/"
                                className="text-white text-decoration-none fw-semibold px-3 py-3"
                            >
                                Chuyên gia y tế
                            </Link>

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

                                    {!isLoggedIn ? (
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
                    </div>
                </div>
            </div>

            {/* ================= MAIN NAVBAR ================= */}
            <nav className="navbar navbar-expand-xl bg-white shadow-sm">
                <div className="container-fluid px-5">



                    {/* Mobile button */}
                    <button
                        className="navbar-toggler"
                        type="button"
                        data-bs-toggle="collapse"
                        data-bs-target="#mainNavbar"
                        aria-controls="mainNavbar"
                        aria-expanded="false"
                        aria-label="Toggle navigation"
                    >
                        <span className="navbar-toggler-icon"></span>
                    </button>

                    {/* Menu */}
                    <div
                        className="collapse navbar-collapse"
                        id="mainNavbar"
                    >
                        {/* Logo */}
                        <Link
                            to="/dashboard"
                            className="navbar-brand me-3"
                        >
                            <img
                                src={logo}
                                alt="Bệnh viện Đại học Y Dược Thành phố Hồ Chí Minh"
                                style={{
                                    height: "70px",
                                    width: "auto",
                                }}
                            />
                        </Link>
                        <ul className="navbar-nav align-items-xl-center">

                            <li className="nav-item">
                                <NavLink
                                    to="/dashboard"
                                    className={navClass}
                                >
                                    Về Bệnh viện
                                    <i className="bi bi-chevron-down ms-2 small"></i>
                                </NavLink>
                            </li>

                            <li className="nav-item">
                                <NavLink
                                    to="/departments"
                                    className={navClass}
                                >
                                    Chuyên khoa
                                    <i className="bi bi-chevron-down ms-2 small"></i>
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

                            <li className="nav-item">
                                <NavLink
                                    to="/services"
                                    className={navClass}
                                >
                                    Dịch vụ
                                    <i className="bi bi-chevron-down ms-2 small"></i>
                                </NavLink>
                            </li>

                            <li className="nav-item">
                                <NavLink
                                    to="/health-articles"
                                    className={navClass}
                                >
                                    Thư viện sức khỏe
                                    <i className="bi bi-chevron-down ms-2 small"></i>
                                </NavLink>
                            </li>

                            <li className="nav-item">
                                <NavLink
                                    to="/news"
                                    className={navClass}
                                >
                                    Tin tức & Sự kiện
                                    <i className="bi bi-chevron-down ms-2 small"></i>
                                </NavLink>
                            </li>

                            <li className="nav-item">
                                <NavLink
                                    to="/support"
                                    className={navClass}
                                >
                                    Hỗ trợ người bệnh
                                    <i className="bi bi-chevron-down ms-2 small"></i>
                                </NavLink>
                            </li>

                        </ul>
                    </div>
                </div>
            </nav>

        </header>
    );
}