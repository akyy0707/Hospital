import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import appointmentService from "../../services/appointmentService";

export default function DoctorEncounterQueuePage() {
    const [encounters, setEncounters] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let isCurrent = true;

        appointmentService.getMyOpenEncounters()
            .then((result) => {
                if (isCurrent) setEncounters(result);
            })
            .catch((requestError) => {
                if (isCurrent) {
                    setError(
                        requestError?.response?.data?.message ||
                        "Không thể tải danh sách lượt khám."
                    );
                }
            })
            .finally(() => {
                if (isCurrent) setLoading(false);
            });

        return () => {
            isCurrent = false;
        };
    }, []);

    return (
        <div>
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
                <div>
                    <h1 className="h3 fw-bold mb-1">Lượt khám đang tiếp nhận</h1>
                    <p className="text-secondary mb-0">
                        Bao gồm các lượt được chuyển đến bác sĩ hiện tại.
                    </p>
                </div>
                <Link to="/doctor/scan-qr" className="btn btn-primary">
                    Quét QR check-in
                </Link>
            </div>

            {error && <div className="alert alert-danger">{error}</div>}

            {loading ? (
                <div className="text-secondary">Đang tải danh sách lượt khám...</div>
            ) : encounters.length === 0 ? (
                <div className="card border-0 shadow-sm">
                    <div className="card-body text-center py-5 text-secondary">
                        Hiện chưa có lượt khám đã check-in được phân công cho bạn.
                    </div>
                </div>
            ) : (
                <div className="card border-0 shadow-sm">
                    <div className="table-responsive">
                        <table className="table table-hover align-middle mb-0">
                            <thead className="table-light">
                                <tr>
                                    <th className="ps-3">Mã lịch</th>
                                    <th>Bệnh nhân</th>
                                    <th>Khoa</th>
                                    <th>Check-in</th>
                                    <th>Chuyển khoa</th>
                                    <th aria-label="Thao tác" />
                                </tr>
                            </thead>
                            <tbody>
                                {encounters.map((encounter) => (
                                    <tr key={encounter.encounterId}>
                                        <td className="ps-3">{encounter.appointmentCode}</td>
                                        <td>{encounter.patientName}</td>
                                        <td>{encounter.departmentName}</td>
                                        <td>
                                            {encounter.checkedInAt
                                                ? new Date(encounter.checkedInAt).toLocaleString("vi-VN")
                                                : "—"}
                                        </td>
                                        <td>{encounter.referrals.length}</td>
                                        <td className="text-end pe-3">
                                            <Link
                                                to={`/doctor/encounters/${encounter.encounterId}`}
                                                className="btn btn-sm btn-outline-primary"
                                            >
                                                Mở lượt khám
                                            </Link>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
}
