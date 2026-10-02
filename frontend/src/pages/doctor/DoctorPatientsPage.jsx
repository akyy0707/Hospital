import { useEffect, useState } from "react";
import appointmentService from "../../services/appointmentService";

function DoctorPatientsPage() {
    const [patients, setPatients] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        appointmentService.getDoctorPatients()
            .then(setPatients)
            .catch((err) => setError(err.response?.data?.message || "Không thể tải danh sách bệnh nhân."))
            .finally(() => setLoading(false));
    }, []);

    return (
        <>
            <div className="mb-4">
                <h1 className="h3 fw-bold mb-1">Bệnh nhân của tôi</h1>
                <p className="text-secondary mb-0">Bệnh nhân từng có lịch hẹn với bạn.</p>
            </div>
            {error && <div className="alert alert-danger">{error}</div>}
            <section className="bg-white border rounded">
                {loading ? (
                    <div className="text-center py-5"><div className="spinner-border text-primary" role="status" /></div>
                ) : patients.length === 0 ? (
                    <p className="text-secondary text-center py-5 mb-0">Chưa có bệnh nhân.</p>
                ) : (
                    <div className="table-responsive">
                        <table className="table table-hover align-middle mb-0">
                            <thead className="table-light"><tr><th className="ps-3">Bệnh nhân</th><th>Điện thoại</th><th>Giới tính</th><th>Ngày sinh</th><th>Số lịch hẹn</th><th>Lần khám gần nhất</th></tr></thead>
                            <tbody>
                                {patients.map((patient) => (
                                    <tr key={patient.patientId}>
                                        <td className="ps-3 fw-semibold">{patient.fullName}</td>
                                        <td>{patient.phone || "Chưa cập nhật"}</td>
                                        <td>{patient.gender || "—"}</td>
                                        <td>{patient.dateOfBirth ? new Date(patient.dateOfBirth).toLocaleDateString("vi-VN") : "—"}</td>
                                        <td>{patient.appointmentCount}</td>
                                        <td>{new Date(patient.lastAppointmentDate).toLocaleDateString("vi-VN")}</td>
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

export default DoctorPatientsPage;