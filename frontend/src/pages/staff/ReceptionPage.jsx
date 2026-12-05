import { useCallback, useEffect, useState } from "react";
import appointmentService from "../../services/appointmentService";
import AppSelect from "../../components/AppSelect";

const STATUS_LABEL = {
    Pending: "Chờ xác nhận",
    Confirmed: "Đã xác nhận",
    CheckedIn: "Đã check-in",
    Completed: "Hoàn tất",
    Cancelled: "Đã huỷ",
};

const today = () => new Date().toLocaleDateString("sv-SE");

export default function ReceptionPage() {
    const [date, setDate] = useState(today);
    const [status, setStatus] = useState("");
    const [appointments, setAppointments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [busyId, setBusyId] = useState(null);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const load = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const data = await appointmentService.getAll({
                date: date || undefined,
                status: status || undefined,
            });
            setAppointments(Array.isArray(data) ? data : []);
        } catch (err) {
            setError(err.response?.data?.message || "Không thể tải danh sách lịch hẹn.");
        } finally {
            setLoading(false);
        }
    }, [date, status]);

    useEffect(() => {
        let current = true;
        appointmentService
            .getAll({ date: date || undefined, status: status || undefined })
            .then((data) => {
                if (current) setAppointments(Array.isArray(data) ? data : []);
            })
            .catch((err) => {
                if (current) setError(err.response?.data?.message || "Không thể tải danh sách lịch hẹn.");
            })
            .finally(() => {
                if (current) setLoading(false);
            });
        return () => {
            current = false;
        };
    }, [date, status]);

    const run = async (appointmentId, action, successMessage) => {
        setBusyId(appointmentId);
        setError("");
        setNotice("");
        try {
            await action(appointmentId);
            setNotice(successMessage);
            await load();
        } catch (err) {
            setError(err.response?.data?.message || "Không thể thực hiện thao tác.");
        } finally {
            setBusyId(null);
        }
    };

    const isToday = date === today();

    return (
        <div className="staff-page-content">
            <header className="doctor-subpage-heading">
                <div>
                    <span className="doctor-dashboard-eyebrow">TIẾP ĐÓN BỆNH NHÂN</span>
                    <h1>Quầy lễ tân</h1>
                    <p>Xác nhận lịch hẹn và check-in bệnh nhân tại quầy.</p>
                </div>
            </header>

            <div className="doctor-filter-panel row g-3 mb-3">
                <div className="col-sm-6 col-md-4">
                    <label className="form-label" htmlFor="reception-date">Ngày khám</label>
                    <input
                        id="reception-date"
                        type="date"
                        className="form-control"
                        value={date}
                        onChange={(event) => {
                            setLoading(true);
                            setDate(event.target.value);
                        }}
                    />
                </div>
                <div className="col-sm-6 col-md-4">
                    <label className="form-label" htmlFor="reception-status">Trạng thái</label>
                    <AppSelect
                        id="reception-status"
                        value={status}
                        onChange={(event) => {
                            setLoading(true);
                            setStatus(event.target.value);
                        }}
                    >
                        <option value="">Tất cả</option>
                        {Object.entries(STATUS_LABEL).map(([value, label]) => (
                            <option key={value} value={value}>{label}</option>
                        ))}
                    </AppSelect>
                </div>
            </div>

            {error && <div className="alert alert-danger">{error}</div>}
            {notice && <div className="alert alert-success">{notice}</div>}

            <section className="doctor-data-panel">
                {loading ? (
                    <div className="text-center py-5"><div className="spinner-border text-primary" role="status" /></div>
                ) : appointments.length === 0 ? (
                    <p className="text-secondary text-center py-5 mb-0">Không có lịch hẹn.</p>
                ) : (
                    <div className="table-responsive">
                        <table className="table table-hover align-middle mb-0 doctor-staff-table">
                            <thead>
                                <tr>
                                    <th className="ps-3">Giờ</th>
                                    <th>Mã lịch</th>
                                    <th>Bệnh nhân</th>
                                    <th>Bác sĩ / Khoa</th>
                                    <th>Trạng thái</th>
                                    <th />
                                </tr>
                            </thead>
                            <tbody>
                                {appointments.map((item) => (
                                    <tr key={item.appointmentId}>
                                        <td className="ps-3">
                                            {item.startTime?.slice(0, 5)} - {item.endTime?.slice(0, 5)}
                                            <div className="small text-secondary">
                                                {new Date(item.appointmentDate).toLocaleDateString("vi-VN")}
                                            </div>
                                        </td>
                                        <td>{item.appointmentCode}</td>
                                        <td>
                                            {item.patientName}
                                            <div className="small text-secondary">{item.patientPhone || "Chưa có SĐT"}</div>
                                        </td>
                                        <td>
                                            {item.doctorName}
                                            <div className="small text-secondary">{item.departmentName}</div>
                                        </td>
                                        <td>{STATUS_LABEL[item.status] || item.status}</td>
                                        <td className="text-end pe-3">
                                            {item.status === "Pending" && (
                                                <button
                                                    type="button"
                                                    className="btn btn-sm btn-outline-primary me-2"
                                                    disabled={busyId === item.appointmentId}
                                                    onClick={() => run(item.appointmentId, appointmentService.confirm, "Đã xác nhận lịch hẹn.")}
                                                >
                                                    Xác nhận
                                                </button>
                                            )}
                                            {(item.status === "Pending" || item.status === "Confirmed") && isToday && (
                                                <button
                                                    type="button"
                                                    className="btn btn-sm btn-success"
                                                    disabled={busyId === item.appointmentId}
                                                    onClick={() => run(item.appointmentId, appointmentService.checkInAtDesk, "Đã check-in bệnh nhân.")}
                                                >
                                                    Check-in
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
        </div>
    );
}