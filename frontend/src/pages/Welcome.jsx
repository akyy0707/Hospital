import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Header from "../components/layout/Header";
import logo from "../assets/logo.png";
import departmentService from "../services/departmentService";

export default function Welcome() {
    const navigate = useNavigate();
    const [departments, setDepartments] = useState([]);
    const [departmentsLoading, setDepartmentsLoading] = useState(true);
    const [departmentsError, setDepartmentsError] = useState(false);

    useEffect(() => {
        const loadDepartments = async () => {
            try {
                const data = await departmentService.getAll();
                setDepartments(data.filter((department) => department.isActive));
            } catch (error) {
                console.error("Load departments error:", error);
                setDepartmentsError(true);
            } finally {
                setDepartmentsLoading(false);
            }
        };

        loadDepartments();
    }, []);

    const handleBooking = () => {
        const token = localStorage.getItem("token");

        // Guest → đăng nhập
        if (!token) {
            navigate("/login?returnUrl=/appointments/book");
            return;
        }

        let user = null;

        try {
            user = JSON.parse(
                localStorage.getItem("user") || "null"
            );
        } catch {
            user = null;
        }

        const role = String(
            user?.role ||
            user?.Role ||
            ""
        ).toUpperCase();

        // Patient → đặt lịch
        if (role === "PATIENT") {
            navigate("/appointments/book");
            return;
        }

        // Doctor/Admin
        navigate("/dashboard");
    };

    return (
        <>
            <Header />

            {/* =====================================================
                HERO
            ===================================================== */}
            <section className="bg-primary text-white">

                <div className="container py-5">

                    <div className="row align-items-center g-5">

                        {/* LEFT */}
                        <div className="col-lg-7 py-lg-5">

                            <span className="badge bg-info text-dark px-3 py-2 mb-3">
                                HEALHUB - TRUNG TÂM Y TẾ
                            </span>

                            <h1 className="display-4 fw-bold">
                                Chăm sóc sức khỏe
                                <br />
                                toàn diện cho bạn
                            </h1>

                            <p className="lead mt-3 mb-4">
                                Tra cứu thông tin chuyên khoa, bác sĩ
                                và các dịch vụ chăm sóc sức khỏe.
                            </p>

                            <div className="d-flex flex-wrap gap-2">

                                <button
                                    type="button"
                                    className="btn btn-light btn-lg px-4"
                                    onClick={handleBooking}
                                >
                                    <i className="bi bi-calendar-check me-2"></i>
                                    Đặt lịch khám
                                </button>

                                <Link
                                    to="/appointments/doctors"
                                    className="btn btn-outline-light btn-lg px-4"
                                >
                                    <i className="bi bi-person-badge me-2"></i>
                                    Tìm bác sĩ
                                </Link>

                            </div>

                        </div>

                        {/* RIGHT */}
                        <div className="col-lg-5">

                            <div className="bg-white text-dark rounded-4 shadow p-4">

                                <div className="text-center mb-4">

                                    <img
                                        src={logo}
                                        alt="Bệnh viện HealHub"
                                        className="img-fluid mx-auto d-block"
                                        style={{
                                            width: "180px",
                                            height: "75px",
                                            objectFit: "contain",
                                        }}
                                    />





                                </div>

                                <div className="border rounded-3 p-3 mb-3">

                                    <div className="d-flex align-items-center gap-3">

                                        <i className="bi bi-hospital fs-2 text-primary"></i>

                                        <div>
                                            <div className="fw-bold">
                                                Chuyên khoa
                                            </div>

                                            <small className="text-secondary">
                                                Khám và điều trị chuyên sâu
                                            </small>
                                        </div>

                                    </div>

                                </div>

                                <div className="border rounded-3 p-3 mb-3">

                                    <div className="d-flex align-items-center gap-3">

                                        <i className="bi bi-person-badge fs-2 text-primary"></i>

                                        <div>
                                            <div className="fw-bold">
                                                Đội ngũ bác sĩ
                                            </div>

                                            <small className="text-secondary">
                                                Thông tin bác sĩ chuyên môn
                                            </small>
                                        </div>

                                    </div>

                                </div>

                                <div className="border rounded-3 p-3">

                                    <div className="d-flex align-items-center gap-3">

                                        <i className="bi bi-calendar-check fs-2 text-primary"></i>

                                        <div>
                                            <div className="fw-bold">
                                                Đặt lịch trực tuyến
                                            </div>

                                            <small className="text-secondary">
                                                Đăng ký lịch khám nhanh chóng
                                            </small>
                                        </div>

                                    </div>

                                </div>

                            </div>

                        </div>

                    </div>

                </div>

            </section>

            {/* =====================================================
                SERVICES
            ===================================================== */}
            <section className="py-5">

                <div className="container">

                    <div className="text-center mb-5">

                        <span className="text-primary fw-semibold">
                            DỊCH VỤ
                        </span>

                        <h2 className="fw-bold mt-2">
                            Bạn cần hỗ trợ gì?
                        </h2>

                        <p className="text-secondary">
                            Truy cập nhanh các chức năng của HealHub.
                        </p>

                    </div>

                    <div className="row g-4">

                        <QuickCard
                            icon="bi-hospital"
                            title="Chuyên khoa"
                            description="Tìm hiểu thông tin các chuyên khoa."
                            to="/departments"
                        />

                        <QuickCard
                            icon="bi-person-badge"
                            title="Tìm bác sĩ"
                            description="Xem thông tin đội ngũ bác sĩ."
                            to="/doctors"
                        />

                        <QuickCard
                            icon="bi-calendar-check"
                            title="Đặt lịch khám"
                            description="Đăng ký lịch khám với bác sĩ."
                            onClick={handleBooking}
                        />

                        <QuickCard
                            icon="bi-journal-medical"
                            title="Kiến thức sức khỏe"
                            description="Tham khảo các bài viết sức khỏe."
                            to="/health-articles"
                        />

                    </div>

                </div>

            </section>

            {/* =====================================================
                DEPARTMENTS
            ===================================================== */}
            <section className="py-5 bg-light">

                <div className="container">

                    <div className="d-flex justify-content-between align-items-end mb-4">

                        <div>

                            <span className="text-primary fw-semibold">
                                KHÁM CHỮA BỆNH
                            </span>

                            <h2 className="fw-bold mt-2 mb-1">
                                Chuyên khoa
                            </h2>

                            <p className="text-secondary mb-0">
                                Các chuyên khoa đang hoạt động tại HealHub.
                            </p>

                        </div>

                        <Link
                            to="/departments"
                            className="btn btn-outline-primary"
                        >
                            Xem tất cả
                        </Link>

                    </div>

                    <div className="row g-4">

                        {departmentsLoading ? (
                            <div className="col-12 text-center text-secondary py-4">
                                Đang tải danh sách chuyên khoa...
                            </div>
                        ) : departmentsError ? (
                            <div className="col-12 text-center text-danger py-4">
                                Không thể tải danh sách chuyên khoa.
                            </div>
                        ) : departments.length === 0 ? (
                            <div className="col-12 text-center text-secondary py-4">
                                Chưa có chuyên khoa đang hoạt động.
                            </div>
                        ) : departments.slice(0, 8).map((department) => (

                            <div
                                className="col-md-6 col-lg-4"
                                key={department.departmentId}
                            >

                                <Link
                                    to={`/departments/${department.departmentId}`}
                                    className="card h-100 border-0 shadow-sm text-dark text-decoration-none"
                                >

                                    <div className="card-body p-4">

                                        <div className="d-flex gap-3">

                                            <div className="bg-primary-subtle rounded-3 p-3">
                                                <i
                                                    className="bi bi-hospital fs-2 text-primary"
                                                ></i>
                                            </div>

                                            <div>

                                                <h5 className="fw-bold">
                                                    {department.departmentName}
                                                </h5>

                                                {department.description && (
                                                    <p className="text-secondary">
                                                        {department.description}
                                                    </p>
                                                )}

                                                <span className="text-primary fw-semibold">
                                                    Xem chi tiết
                                                    <i className="bi bi-arrow-right ms-2"></i>
                                                </span>

                                            </div>

                                        </div>

                                    </div>

                                </Link>

                            </div>

                        ))}

                    </div>

                </div>

            </section>

            {/* =====================================================
                DOCTOR
            ===================================================== */}
            <section className="py-5">

                <div className="container">

                    <div className="row align-items-center g-4">

                        <div className="col-lg-7">

                            <span className="text-primary fw-semibold">
                                ĐỘI NGŨ CHUYÊN MÔN
                            </span>

                            <h2 className="fw-bold mt-2">
                                Đội ngũ bác sĩ
                            </h2>

                            <p className="text-secondary">
                                Tìm hiểu thông tin chuyên môn, chuyên khoa
                                và lịch làm việc của các bác sĩ.
                            </p>

                            <Link
                                to="/doctors"
                                className="btn btn-primary"
                            >
                                Xem danh sách bác sĩ
                                <i className="bi bi-arrow-right ms-2"></i>
                            </Link>

                        </div>

                        <div className="col-lg-5">

                            <div className="bg-light rounded-4 p-5 text-center">

                                <i className="bi bi-people display-1 text-primary"></i>

                                <h4 className="fw-bold mt-3">
                                    Bác sĩ chuyên khoa
                                </h4>

                                <p className="text-secondary mb-0">
                                    Tra cứu thông tin và chuyên môn bác sĩ.
                                </p>

                            </div>

                        </div>

                    </div>

                </div>

            </section>

            {/* =====================================================
                CTA
            ===================================================== */}
            <section className="py-5">

                <div className="container">

                    <div className="bg-primary text-white rounded-4 p-4 p-lg-5">

                        <div className="row align-items-center">

                            <div className="col-lg-8">

                                <h2 className="fw-bold">
                                    Bạn muốn đặt lịch khám?
                                </h2>

                                <p className="mb-0">
                                    Đăng ký tài khoản bệnh nhân để lựa chọn
                                    bác sĩ và thời gian khám phù hợp.
                                </p>

                            </div>

                            <div className="col-lg-4 text-lg-end mt-3 mt-lg-0">

                                <button
                                    type="button"
                                    className="btn btn-light btn-lg"
                                    onClick={handleBooking}
                                >
                                    Đặt lịch ngay
                                    <i className="bi bi-arrow-right ms-2"></i>
                                </button>

                            </div>

                        </div>

                    </div>

                </div>

            </section>

        </>
    );
}


function QuickCard({
    icon,
    title,
    description,
    to,
    onClick,
}) {
    const content = (
        <div className="card-body p-4 text-center">

            <i
                className={`bi ${icon} display-5 text-primary`}
            ></i>

            <h5 className="fw-bold mt-3">
                {title}
            </h5>

            <p className="text-secondary mb-0">
                {description}
            </p>

        </div>
    );

    if (onClick) {
        return (
            <div className="col-6 col-lg-3">

                <button
                    type="button"
                    className="card border-0 shadow-sm h-100 w-100 bg-white"
                    onClick={onClick}
                >
                    {content}
                </button>

            </div>
        );
    }

    return (
        <div className="col-6 col-lg-3">

            <Link
                to={to}
                className="card border-0 shadow-sm h-100 text-dark text-decoration-none"
            >
                {content}
            </Link>

        </div>
    );
}