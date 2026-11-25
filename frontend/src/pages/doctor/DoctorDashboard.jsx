import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import appointmentService from "../../services/appointmentService";
import doctorService from "../../services/doctorService";

const getDateKey = (value) => {
    const date = new Date(value);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

const todayKey = getDateKey(new Date());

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
        return <div className="text-center py-5"><div className="spinner-border text-primary" role="status" /></div>;
    }

    return (
        <>
            <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
                <div>
                    <p className="text-primary fw-semibold mb-1">KHU VỰC BÁC SĨ</p>
                    <h1 className="h3 fw-bold mb-1">Xin chào, {profile?.fullName || "bác sĩ"}</h1>
                    <p className="text-secondary mb-0">{profile?.specialization || "Theo dõi lịch khám và công việc của bạn."}</p>
                </div>
                <Link to="/doctor/schedules" className="btn btn-primary">Đăng ký lịch làm việc</Link>
            </div>

            {error && <div className="alert alert-danger">{error}</div>}

            <div className="row g-3 mb-4">
                <div className="col-sm-6 col-xl-4">
                    <div className="bg-white border rounded p-4 h-100">
                        <div className="text-secondary">Lịch khám hôm nay</div>
                        <div className="display-6 fw-bold">{todaysAppointments.length}</div>
                        <Link to="/doctor/appointments" className="small">Xem lịch hôm nay và lịch sắp tới</Link>
                    </div>
                </div>
                <div className="col-sm-6 col-xl-4">
                    <div className="bg-white border rounded p-4 h-100">
                        <div className="text-secondary">Tất cả lịch hẹn</div>
                        <div className="display-6 fw-bold">{appointments.length}</div>
                        <Link to="/doctor/appointments" className="small">Mở danh sách lịch hẹn</Link>
                    </div>
                </div>
                <div className="col-sm-6 col-xl-4">
                    <div className="bg-white border rounded p-4 h-100">
                        <div className="text-secondary">Bệnh nhân đã khám</div>
                        <div className="display-6 fw-bold">{patientCount}</div>
                        <Link to="/doctor/patients" className="small">Xem danh sách bệnh nhân</Link>
                    </div>
                </div>
            </div>

            <section className="bg-white border rounded">
                <div className="d-flex justify-content-between align-items-center p-3 border-bottom">
                    <h2 className="h5 fw-bold mb-0">Lịch khám hôm nay</h2>
                    <Link to="/doctor/appointments" className="small">Tất cả lịch hẹn</Link>
                </div>
                {todaysAppointments.length === 0 ? (
                    <p className="text-secondary text-center py-5 mb-0">Hôm nay chưa có lịch khám.</p>
                ) : (
                    <div className="table-responsive">
                        <table className="table align-middle mb-0">
                            <thead className="table-light"><tr><th className="ps-3">Giờ</th><th>Bệnh nhân</th><th>Dịch vụ</th><th>Trạng thái</th></tr></thead>
                            <tbody>
                                {todaysAppointments.map((appointment) => (
                                    <tr key={appointment.appointmentId}>
                                        <td className="ps-3">{appointment.startTime.slice(0, 5)} - {appointment.endTime.slice(0, 5)}</td>
                                        <td>{appointment.patientName}</td>
                                        <td>{appointment.serviceName || "Khám theo bác sĩ"}</td>
                                        <td>{appointment.status}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </>
    );
}

export default DoctorDashboard;