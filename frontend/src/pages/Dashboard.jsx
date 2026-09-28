import { Link } from "react-router-dom";
import { useEffect, useState } from "react";

export default function Dashboard() {

    const [user, setUser] = useState(null);
    const [role, setRole] = useState("");

    useEffect(() => {

        try {
            const storedUser = JSON.parse(
                localStorage.getItem("user") || "null"
            );

            setUser(storedUser);

            const currentRole = String(
                storedUser?.role ||
                storedUser?.Role ||
                ""
            ).toUpperCase();

            setRole(currentRole);

        } catch {
            setUser(null);
            setRole("");
        }

    }, []);

    const fullName =
        user?.fullName ||
        user?.FullName ||
        user?.name ||
        "Người dùng";

    // ============================================================
    // CHƯA CÓ ROLE
    // ============================================================

    if (!role) {
        return (
            <div className="container py-5">

                <div className="alert alert-warning">
                    Không xác định được vai trò tài khoản.
                </div>

            </div>
        );
    }

    return (
        <div className="bg-light min-vh-100">

            {/* =====================================================
                HEADER DASHBOARD
            ===================================================== */}
            <section className="bg-primary text-white">

                <div className="container py-4">

                    <div className="d-flex justify-content-between align-items-center">

                        <div>

                            <p className="mb-1 opacity-75">
                                Xin chào,
                            </p>

                            <h2 className="fw-bold mb-1">
                                {fullName}
                            </h2>

                            <span className="badge bg-light text-primary">
                                {role}
                            </span>

                        </div>

                        <div className="d-none d-md-block">

                            <i className="bi bi-speedometer2 display-5"></i>

                        </div>

                    </div>

                </div>

            </section>

            {/* =====================================================
                PATIENT DASHBOARD
            ===================================================== */}
            {role === "PATIENT" && (
                <PatientDashboard />
            )}

            {/* =====================================================
                DOCTOR DASHBOARD
            ===================================================== */}
            {role === "DOCTOR" && (
                <DoctorDashboard />
            )}

            {/* =====================================================
                ADMIN DASHBOARD
            ===================================================== */}
            {role === "ADMIN" && (
                <AdminDashboard />
            )}

        </div>
    );
}


/* ================================================================
   PATIENT DASHBOARD
================================================================ */

function PatientDashboard() {

    return (
        <main className="container py-5">

            {/* QUICK ACTIONS */}

            <h4 className="fw-bold mb-4">
                Tổng quan bệnh nhân
            </h4>

            <div className="row g-4">

                <DashboardCard
                    icon="bi-calendar-plus"
                    title="Đặt lịch khám"
                    description="Tìm bác sĩ và đăng ký lịch khám."
                    to="/appointments/book"
                />

                <DashboardCard
                    icon="bi-calendar-check"
                    title="Lịch hẹn của tôi"
                    description="Xem và quản lý các lịch hẹn."
                    to="/patient/appointments"
                />

                <DashboardCard
                    icon="bi-file-medical"
                    title="Hồ sơ bệnh án"
                    description="Xem lịch sử khám và hồ sơ y tế."
                    to="/patient/medical-history"
                />

                <DashboardCard
                    icon="bi-person"
                    title="Thông tin cá nhân"
                    description="Xem và cập nhật thông tin."
                    to="/patient/profile"
                />

            </div>

            {/* INFORMATION */}

            <div className="row g-4 mt-2">

                <div className="col-lg-8">

                    <div className="card border-0 shadow-sm">

                        <div className="card-body p-4">

                            <h5 className="fw-bold mb-4">
                                Lịch hẹn sắp tới
                            </h5>

                            <div className="text-center py-4">

                                <i className="bi bi-calendar3 display-4 text-secondary"></i>

                                <p className="text-secondary mt-3 mb-3">
                                    Chưa có lịch hẹn sắp tới.
                                </p>

                                <Link
                                    to="/appointments/book"
                                    className="btn btn-primary"
                                >
                                    Đặt lịch khám
                                </Link>

                            </div>

                        </div>

                    </div>

                </div>

                <div className="col-lg-4">

                    <div className="card border-0 shadow-sm">

                        <div className="card-body p-4">

                            <h5 className="fw-bold">
                                Thông tin sức khỏe
                            </h5>

                            <p className="text-secondary">
                                Theo dõi thông tin khám chữa bệnh
                                của bạn tại HealHub.
                            </p>

                            <Link
                                to="/patient/medical-history"
                                className="btn btn-outline-primary"
                            >
                                Xem hồ sơ
                            </Link>

                        </div>

                    </div>

                </div>

            </div>

        </main>
    );
}


/* ================================================================
   DOCTOR DASHBOARD
================================================================ */

function DoctorDashboard() {

    return (
        <main className="container py-5">

            <h4 className="fw-bold mb-4">
                Tổng quan bác sĩ
            </h4>

            <div className="row g-4">

                <DashboardCard
                    icon="bi-calendar-week"
                    title="Lịch làm việc"
                    description="Quản lý lịch làm việc và khung giờ khám."
                    to="/doctor-schedules"
                />

                <DashboardCard
                    icon="bi-calendar-check"
                    title="Lịch hẹn"
                    description="Xem các lịch hẹn của bệnh nhân."
                    to="/doctor/appointments"
                />

                <DashboardCard
                    icon="bi-person-vcard"
                    title="Thông tin bác sĩ"
                    description="Xem thông tin hồ sơ chuyên môn."
                    to="/doctors"
                />

                <DashboardCard
                    icon="bi-hospital"
                    title="Chuyên khoa"
                    description="Xem thông tin chuyên khoa."
                    to="/departments"
                />

            </div>

            <div className="row g-4 mt-2">

                <div className="col-md-4">

                    <StatCard
                        icon="bi-calendar-check"
                        number="0"
                        label="Lịch hẹn hôm nay"
                    />

                </div>

                <div className="col-md-4">

                    <StatCard
                        icon="bi-people"
                        number="0"
                        label="Bệnh nhân hôm nay"
                    />

                </div>

                <div className="col-md-4">

                    <StatCard
                        icon="bi-clock"
                        number="0"
                        label="Ca khám còn lại"
                    />

                </div>

            </div>

        </main>
    );
}


/* ================================================================
   ADMIN DASHBOARD
================================================================ */

function AdminDashboard() {

    return (
        <main className="container py-5">

            <h4 className="fw-bold mb-4">
                Tổng quan hệ thống
            </h4>

            <div className="row g-4">

                <DashboardCard
                    icon="bi-person-badge"
                    title="Quản lý bác sĩ"
                    description="Quản lý thông tin đội ngũ bác sĩ."
                    to="/doctors"
                />

                <DashboardCard
                    icon="bi-people"
                    title="Quản lý bệnh nhân"
                    description="Quản lý thông tin bệnh nhân."
                    to="/patients"
                />

                <DashboardCard
                    icon="bi-hospital"
                    title="Quản lý chuyên khoa"
                    description="Quản lý các chuyên khoa."
                    to="/departments"
                />

                <DashboardCard
                    icon="bi-calendar-check"
                    title="Lịch khám"
                    description="Theo dõi lịch khám của hệ thống."
                    to="/appointments"
                />

            </div>

            <div className="row g-4 mt-2">

                <div className="col-md-3">

                    <StatCard
                        icon="bi-people"
                        number="0"
                        label="Bệnh nhân"
                    />

                </div>

                <div className="col-md-3">

                    <StatCard
                        icon="bi-person-badge"
                        number="0"
                        label="Bác sĩ"
                    />

                </div>

                <div className="col-md-3">

                    <StatCard
                        icon="bi-hospital"
                        number="0"
                        label="Chuyên khoa"
                    />

                </div>

                <div className="col-md-3">

                    <StatCard
                        icon="bi-calendar-check"
                        number="0"
                        label="Lịch khám"
                    />

                </div>

            </div>

        </main>
    );
}


/* ================================================================
   DASHBOARD CARD
================================================================ */

function DashboardCard({
    icon,
    title,
    description,
    to,
}) {

    return (
        <div className="col-sm-6 col-lg-3">

            <Link
                to={to}
                className="card border-0 shadow-sm h-100 text-dark text-decoration-none"
            >

                <div className="card-body p-4">

                    <div
                        className="bg-primary-subtle rounded-3 d-flex align-items-center justify-content-center mb-3"
                        style={{
                            width: "55px",
                            height: "55px",
                        }}
                    >

                        <i
                            className={`bi ${icon} fs-3 text-primary`}
                        ></i>

                    </div>

                    <h5 className="fw-bold">
                        {title}
                    </h5>

                    <p className="text-secondary mb-0">
                        {description}
                    </p>

                </div>

            </Link>

        </div>
    );
}


/* ================================================================
   STAT CARD
================================================================ */

function StatCard({
    icon,
    number,
    label,
}) {

    return (
        <div className="card border-0 shadow-sm h-100">

            <div className="card-body p-4">

                <div className="d-flex align-items-center gap-3">

                    <div
                        className="bg-primary-subtle rounded-circle d-flex align-items-center justify-content-center"
                        style={{
                            width: "55px",
                            height: "55px",
                        }}
                    >

                        <i
                            className={`bi ${icon} fs-4 text-primary`}
                        ></i>

                    </div>

                    <div>

                        <h3 className="fw-bold mb-0">
                            {number}
                        </h3>

                        <span className="text-secondary">
                            {label}
                        </span>

                    </div>

                </div>

            </div>

        </div>
    );
}