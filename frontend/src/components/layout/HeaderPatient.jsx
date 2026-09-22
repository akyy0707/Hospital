import { Link, NavLink, useNavigate } from "react-router-dom";
import { useState } from "react";
import logo from "../../assets/logo.png";

export default function HeaderPatient() {
    const navigate = useNavigate();

    const [isLoggedIn, setIsLoggedIn] = useState(
        !!localStorage.getItem("token")
    );

    const navClass = ({ isActive }) =>
        `nav-link fw-semibold px-3 ${
            isActive ? "text-primary" : "text-dark"
        }`;

    const patientNavClass = ({ isActive }) =>
        `nav-link fw-semibold px-3 ${
            isActive ? "text-primary" : "text-dark"
        }`;

    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");

        setIsLoggedIn(false);

        navigate("/");
    };

    return (
        <header className="sticky-top bg-white">

            {/* =====================================================
                TOP BAR
            ===================================================== */}

            <div
                className="bg-primary text-white"
                style={{
                    borderTop: "5px solid #6f42c1",
                }}
            >
                <div className="container-fluid px-5">

                    <div className="d-flex justify-content-between align-items-center">

                        {/* LEFT */}

                        <div className="d-flex align-items-center">

                            <Link
                                to="/dashboard"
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


                        {/* RIGHT */}

                        <div className="d-flex align-items-center">

                            <Link
                                to="/appointments/book"
                                className="text-white text-decoration-none px-3 fw-semibold"
                            >
                                Đặt lịch khám
                            </Link>

                            <span>|</span>

                            <Link
                                to="/"
                                className="text-white text-decoration-none px-3 fw-semibold"
                            >
                                Đấu thầu
                            </Link>

                            <span>|</span>

                            <Link
                                to="/"
                                className="text-white text-decoration-none px-3 fw-semibold"
                            >
                                Liên hệ
                            </Link>


                            {/* USER */}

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
                                                    onClick={() =>
                                                        navigate("/login")
                                                    }
                                                >
                                                    <i className="bi bi-box-arrow-in-right me-2"></i>
                                                    Đăng nhập
                                                </button>
                                            </li>

                                            <li>
                                                <button
                                                    className="dropdown-item"
                                                    onClick={() =>
                                                        navigate("/register")
                                                    }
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
                                                        navigate(
                                                            "/patient/profile"
                                                        )
                                                    }
                                                >
                                                    <i className="bi bi-person-circle me-2"></i>
                                                    Hồ sơ cá nhân
                                                </button>
                                            </li>

                                            <li>
                                                <button
                                                    className="dropdown-item"
                                                    onClick={() =>
                                                        navigate(
                                                            "/patient/appointments"
                                                        )
                                                    }
                                                >
                                                    <i className="bi bi-calendar-check me-2"></i>
                                                    Lịch khám của tôi
                                                </button>
                                            </li>

                                            <li>
                                                <button
                                                    className="dropdown-item"
                                                    onClick={() =>
                                                        navigate(
                                                            "/patient/medical-history"
                                                        )
                                                    }
                                                >
                                                    <i className="bi bi-file-medical me-2"></i>
                                                    Lịch sử khám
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


                            {/* SEARCH */}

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


            {/* =====================================================
                PATIENT NAVBAR
            ===================================================== */}

            <nav className="navbar navbar-expand-xl bg-white shadow-sm">

                <div className="container-fluid px-5">

                    {/* MOBILE */}

                    <button
                        className="navbar-toggler"
                        type="button"
                        data-bs-toggle="collapse"
                        data-bs-target="#patientNavbar"
                        aria-controls="patientNavbar"
                        aria-expanded="false"
                        aria-label="Toggle navigation"
                    >
                        <span className="navbar-toggler-icon"></span>
                    </button>


                    {/* LOGO */}

                    <Link
                        to="/dashboard"
                        className="navbar-brand me-4"
                    >
                        <img
                            src={logo}
                            alt="Bệnh viện"
                            style={{
                                height: "70px",
                                width: "auto",
                            }}
                        />
                    </Link>


                    {/* MENU */}

                    <div
                        className="collapse navbar-collapse"
                        id="patientNavbar"
                    >

                        <ul className="navbar-nav align-items-xl-center">

                            {/* PROFILE */}

                            <li className="nav-item">

                                <NavLink
                                    to="/patient/profile"
                                    className={patientNavClass}
                                >
                                    <i className="bi bi-person me-1"></i>
                                    Hồ sơ của tôi
                                </NavLink>

                            </li>


                            {/* APPOINTMENTS */}

                            <li className="nav-item">

                                <NavLink
                                    to="/patient/appointments"
                                    className={patientNavClass}
                                >
                                    <i className="bi bi-calendar-check me-1"></i>
                                    Lịch khám
                                </NavLink>

                            </li>


                            {/* MEDICAL HISTORY */}

                            <li className="nav-item">

                                <NavLink
                                    to="/patient/medical-history"
                                    className={patientNavClass}
                                >
                                    <i className="bi bi-file-medical me-1"></i>
                                    Lịch sử khám
                                </NavLink>

                            </li>


                            {/* DOCTOR */}

                            <li className="nav-item">

                                <NavLink
                                    to="/appointments/doctors"
                                    className={patientNavClass}
                                >
                                    <i className="bi bi-person-vcard me-1"></i>
                                    Tìm bác sĩ
                                </NavLink>

                            </li>

                        </ul>

                    </div>

                </div>

            </nav>

        </header>
    );
}