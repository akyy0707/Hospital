import { useEffect, useState } from "react";
import appointmentService from "../../services/appointmentService";

function DoctorAppointmentsPage() {
    const [appointments, setAppointments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [confirmingId, setConfirmingId] = useState(null);

    const handleConfirm = async (appointmentId) => {
        setConfirmingId(appointmentId);
        setError("");
        try {
            await appointmentService.confirm(appointmentId);
            setAppointments((current) => current.map((item) =>
                item.appointmentId === appointmentId ? { ...item, status: "Confirmed" } : item));
        } catch (err) {
            setError(err.response?.data?.message || "Không thể xác nhận lịch hẹn.");
        } finally {
            setConfirmingId(null);
        }
    };

    useEffect(() => {
        appointmentService.getDoctorAppointments()
            .then(setAppointments)
            .catch((err) => setError(err.response?.data?.message || "Không thể tải lịch hẹn."))
            .finally(() => setLoading(false));
    }, []);

    return (
        <>
            <div className="mb-4">
                <h1 className="h3 fw-bold mb-1">Tất cả lịch hẹn</h1>
                <p className="text-secondary mb-0">Danh sách lịch khám của bệnh nhân đã đặt với bạn.</p>
            </div>
            {error && <div className="alert alert-danger">{error}</div>}
            <section className="bg-white border rounded">
                {loading ? (
                    <div className="text-center py-5"><div className="spinner-border text-primary" role="status" /></div>
                ) : appointments.length === 0 ? (
                    <p className="text-secondary text-center py-5 mb-0">Chưa có lịch hẹn.</p>
                ) : (
                    <div className="table-responsive">
                        <table className="table table-hover align-middle mb-0">
                            <thead className="table-light"><tr><th className="ps-3">Ngày khám</th><th>Bệnh nhân</th><th>Liên hệ</th><th>Dịch vụ</th><th>Lý do</th><th>Trạng thái</th><th></th></tr></thead>
                            <tbody>
                                {appointments.map((appointment) => (
                                    <tr key={appointment.appointmentId}>
                                        <td className="ps-3">{new Date(appointment.appointmentDate).toLocaleDateString("vi-VN")}<div className="small text-secondary">{appointment.startTime.slice(0, 5)} - {appointment.endTime.slice(0, 5)}</div></td>
                                        <td>{appointment.patientName}</td>
                                        <td>{appointment.patientPhone || "Chưa cập nhật"}</td>
                                        <td>{appointment.serviceName || "Khám theo bác sĩ"}</td>
                                        <td>{appointment.reason || "—"}</td>
                                        <td>{appointment.status}</td>
                                        <td>
                                            {appointment.status === "Pending" && (
                                                <button
                                                    type="button"
                                                    className="btn btn-sm btn-primary"
                                                    disabled={confirmingId === appointment.appointmentId}
                                                    onClick={() => handleConfirm(appointment.appointmentId)}
                                                >
                                                    {confirmingId === appointment.appointmentId ? "Đang xác nhận..." : "Xác nhận"}
                                                </button>
                                            )}
                                        </td>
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

export default DoctorAppointmentsPage;