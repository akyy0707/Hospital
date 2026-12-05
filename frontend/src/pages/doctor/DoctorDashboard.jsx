import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, CalendarDays, ClipboardList, UsersRound } from "lucide-react";
import appointmentService from "../../services/appointmentService";
import doctorService from "../../services/doctorService";

const getDateKey = (value) => {
    const date = new Date(value);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

const todayKey = getDateKey(new Date());

const statusLabels = {
    Pending: "Chờ xác nhận",
    Confirmed: "Đã xác nhận",
    CheckedIn: "Đã check-in",
    Completed: "Hoàn thành",
    Cancelled: "Đã hủy",
};

const getStatusLabel = (status) => statusLabels[status] || status;

function DoctorDashboard() {
    const [profile, setProfile] = useState(null);
    const [appointments, setAppointments] = useState([]);
    const [patientCount, setPatientCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const loadDashboard = async () => {
            try {
                const [doctor, doctorAppointments, patients] = await Promise.all([
                    doctorService.getMine(),
                    appointmentService.getDoctorAppointments(),
                    appointmentService.getDoctorPatients(),
                ]);
                setProfile(doctor);
                setAppointments(doctorAppointments);
                setPatientCount(patients.length);
            } catch (err) {
                setError(err.response?.data?.message || "Không thể tải dữ liệu tổng quan.");
            } finally {
                setLoading(false);
            }
        };

        loadDashboard();
    }, []);

    const todaysAppointments = appointments.filter(
        (appointment) => getDateKey(appointment.appointmentDate) === todayKey
    );

    if (loading) {
        return (
            <div className="doctor-dashboard-loading" role="status" aria-label="Đang tải tổng quan">
                <div className="spinner-border text-primary" />
            </div>
        );
    }

    return (
        <div className="doctor-dashboard">
            <section className="doctor-welcome-panel">
                <div className="doctor-welcome-copy">
                    <span className="doctor-dashboard-eyebrow">KHU VỰC BÁC SĨ</span>
                    <h1>Xin chào, {profile?.fullName || "bác sĩ"}</h1>
                    <p>{profile?.specialization || "Theo dõi lịch khám và công việc của bạn."}</p>
                    <span className="doctor-today-date">
                        <CalendarDays size={15} />
                        {new Date().toLocaleDateString("vi-VN", {
                            weekday: "long",
                            day: "numeric",
                            month: "long",
                            year: "numeric",
                        })}
                    </span>
                </div>
                <Link to="/doctor/schedules" className="doctor-primary-action">
                    <CalendarDays size={17} />
                    Đăng ký lịch làm việc
                </Link>
                <div className="doctor-welcome-decoration" aria-hidden="true" />
            </section>

            {error && <div className="alert alert-danger doctor-dashboard-error" role="alert">{error}</div>}

            <section className="doctor-stat-grid" aria-label="Thống kê công việc">
                <article className="doctor-stat-card">
                    <span className="doctor-stat-icon doctor-stat-icon--teal"><CalendarDays size={20} /></span>
                    <span className="doctor-stat-label">Lịch khám hôm nay</span>
                    <strong className="doctor-stat-value">{todaysAppointments.length}</strong>
                    <Link to="/doctor/appointments" className="doctor-stat-link">
                        Xem lịch hôm nay <ArrowUpRight size={15} />
                    </Link>
                </article>
                <article className="doctor-stat-card">
                    <span className="doctor-stat-icon doctor-stat-icon--blue"><ClipboardList size={20} /></span>
                    <span className="doctor-stat-label">Tất cả lịch hẹn</span>
                    <strong className="doctor-stat-value">{appointments.length}</strong>
                    <Link to="/doctor/appointments" className="doctor-stat-link">
                        Mở danh sách lịch <ArrowUpRight size={15} />
                    </Link>
                </article>
                <article className="doctor-stat-card">
                    <span className="doctor-stat-icon doctor-stat-icon--purple"><UsersRound size={20} /></span>
                    <span className="doctor-stat-label">Bệnh nhân đã khám</span>
                    <strong className="doctor-stat-value">{patientCount}</strong>
                    <Link to="/doctor/patients" className="doctor-stat-link">
                        Xem bệnh nhân <ArrowUpRight size={15} />
                    </Link>
                </article>
            </section>

            <section className="doctor-appointments-panel">
                <div className="doctor-panel-heading">
                    <div>
                        <span className="doctor-panel-eyebrow">LỊCH TRÌNH</span>
                        <h2>Lịch khám hôm nay</h2>
                    </div>
                    <Link to="/doctor/appointments" className="doctor-panel-link">
                        Tất cả lịch hẹn <ArrowUpRight size={16} />
                    </Link>
                </div>
                {todaysAppointments.length === 0 ? (
                    <div className="doctor-empty-appointments">
                        <span><CalendarDays size={22} /></span>
                        <strong>Hôm nay chưa có lịch khám</strong>
                        <p>Lịch hẹn mới sẽ xuất hiện tại đây.</p>
                    </div>
                ) : (
                    <div className="table-responsive">
                        <table className="table align-middle mb-0 doctor-appointments-table">
                            <thead><tr><th>Giờ khám</th><th>Bệnh nhân</th><th>Dịch vụ</th><th>Trạng thái</th></tr></thead>
                            <tbody>
                                {todaysAppointments.map((appointment) => (
                                    <tr key={appointment.appointmentId}>
                                        <td><span className="doctor-appointment-time">{appointment.startTime.slice(0, 5)} – {appointment.endTime.slice(0, 5)}</span></td>
                                        <td>{appointment.patientName}</td>
                                        <td>{appointment.serviceName || "Khám theo bác sĩ"}</td>
                                        <td><span className={`doctor-status-badge doctor-status-badge--${appointment.status.toLowerCase()}`}>{getStatusLabel(appointment.status)}</span></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </div>
    );
}

export default DoctorDashboard;