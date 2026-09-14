import { Link } from "react-router-dom";

export default function DashboardHeader() {
    return (
        <>
            {/* Thanh trên cùng */}
            <div className="bg-primary text-white">
                <div className="container-fluid px-4">
                    <div className="d-flex justify-content-between align-items-center py-2">

                        <div className="d-flex gap-4 small">
                            <span>
                                <i className="bi bi-telephone me-2"></i>
                                Hotline: 028 3855 4269
                            </span>

                            <span>
                                <i className="bi bi-envelope me-2"></i>
                                bvdhyd@umc.edu.vn
                            </span>
                        </div>

                        <div className="d-flex gap-3 small">
                            <span>Tiếng Việt</span>
                            <span>English</span>
                        </div>

                    </div>
                </div>
            </div>

            {/* Header chính */}
            <nav className="navbar navbar-expand-lg bg-white shadow-sm sticky-top">
                <div className="container-fluid px-4">

                    {/* Logo */}
                    <Link
                        to="/dashboard"
                        className="navbar-brand d-flex align-items-center"
                    >
                        <img
                            src="/src/assets/logo.png"
                            alt="Hospital"
                            style={{
                                height: "55px",
                                objectFit: "contain",
                            }}
                        />
                    </Link>

                    {/* Menu */}
                    <div className="d-flex align-items-center gap-4">

                        <Link
                            to="/dashboard"
                            className="text-dark text-decoration-none fw-semibold"
                        >
                            Trang chủ
                        </Link>

                        <Link
                            to="/departments"
                            className="text-dark text-decoration-none fw-semibold"
                        >
                            Chuyên khoa
                        </Link>

                        <Link
                            to="/doctors"
                            className="text-dark text-decoration-none fw-semibold"
                        >
                            Bác sĩ
                        </Link>

                        <Link
                            to="/appointments"
                            className="text-dark text-decoration-none fw-semibold"
                        >
                            Lịch khám
                        </Link>

                        <Link
                            to="/patients"
                            className="text-dark text-decoration-none fw-semibold"
                        >
                            Bệnh nhân
                        </Link>

                        <button className="btn btn-primary rounded-pill px-4">
                            <i className="bi bi-calendar-check me-2"></i>
                            Đặt lịch khám
                        </button>

                        <button className="btn btn-outline-primary rounded-circle">
                            <i className="bi bi-person"></i>
                        </button>

                    </div>

                </div>
            </nav>
        </>
    );
}