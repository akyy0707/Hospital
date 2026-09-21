import { Link, Outlet } from "react-router-dom";

function PatientLayout() {
    return (
        <div className="patient-layout">
            <aside className="patient-sidebar">
                <div className="sidebar-logo">
                    🏥 Hospital
                </div>

                <nav>
                    <Link to="/dashboard">
                        🏠 Dashboard
                    </Link>

                    <Link to="/patient/profile">
                        👤 Hồ sơ của tôi
                    </Link>

                    <Link to="/patient/medical-history">
                        📋 Lịch sử khám
                    </Link>

                    <Link to="/patient/appointments">
                        📅 Lịch khám
                    </Link>

                    <Link to="/appointments/doctors">
                        👨‍⚕️ Tìm bác sĩ
                    </Link>

                    <Link to="/appointments/book">
                        ➕ Đặt lịch khám
                    </Link>
                </nav>
            </aside>

            <section className="patient-content">
                <Outlet />
            </section>
        </div>
    );
}

export default PatientLayout;