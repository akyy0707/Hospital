import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import patientService from "../../services/patientService";

const STATUS_LABEL = { Open: "Đang khám", Closed: "Đã hoàn tất" };

export default function PatientEncountersPage() {
    const [encounters, setEncounters] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let current = true;
        patientService
            .getMyEncounters()
            .then((data) => {
                if (current) setEncounters(Array.isArray(data) ? data : []);
            })
            .catch((err) => {
                if (current) setError(err?.response?.data?.message || "Không thể tải danh sách lượt khám.");
            })
            .finally(() => {
                if (current) setLoading(false);
            });
        return () => {
            current = false;
        };
    }, []);

    return (
        <div className="container py-4">
            <h1 className="h3 fw-bold mb-1">Lượt khám của tôi</h1>
            <p className="text-secondary">Bệnh án, kết quả cận lâm sàng, đơn thuốc và hóa đơn của từng lần khám.</p>
            {error && <div className="alert alert-danger">{error}</div>}
            {loading ? (
                <div className="text-center py-5"><div className="spinner-border text-primary" role="status" /></div>
            ) : encounters.length === 0 ? (
                <p className="text-secondary">Bạn chưa có lượt khám nào.</p>
            ) : (
                <div className="list-group">
                    {encounters.map((item) => (
                        <Link
                            key={item.encounterId}
                            to={`/patient/encounters/${item.encounterId}`}
                            className="list-group-item list-group-item-action"
                        >
                            <div className="d-flex flex-wrap justify-content-between gap-2">
                                <div>
                                    <strong>{new Date(item.appointmentDate).toLocaleDateString("vi-VN")}</strong>
                                    {" · "}{item.departmentName}
                                    <div className="small text-secondary">
                                        BS {item.doctorName} · {item.appointmentCode}
                                    </div>
                                    {item.primaryDiagnosis && (
                                        <div className="small">Chẩn đoán: {item.primaryDiagnosis}</div>
                                    )}
                                </div>
                                <div className="text-end">
                                    <span className="badge text-bg-secondary">{STATUS_LABEL[item.status] || item.status}</span>
                                    {item.invoiceStatus && (
                                        <div className="small text-secondary mt-1">Hóa đơn: {item.invoiceStatus}</div>
                                    )}
                                </div>
                            </div>
                        </Link>
                    ))}
                </div>
            )}
        </div>
    );
}