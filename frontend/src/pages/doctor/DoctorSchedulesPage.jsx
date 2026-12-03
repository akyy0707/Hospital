import { useEffect, useState, useCallback } from "react";
import doctorScheduleService from "../../services/doctorScheduleService";
import AppSelect from "../../components/AppSelect";

const days = ["Chủ nhật", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7"];
const initialForm = { dayOfWeek: "1", startTime: "08:00", endTime: "12:00", durationMinutes: 30, session: "Buổi sáng", maxPatients: 20 };

function DoctorSchedulesPage() {
    const [schedules, setSchedules] = useState([]);
    const [form, setForm] = useState(initialForm);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const loadSchedules = useCallback(async () => {
        try {
            setSchedules(await doctorScheduleService.getMine());
        } catch (err) {
            setError(err.response?.data?.message || "Không thể tải lịch làm việc.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const run = async () => {
            await loadSchedules();
        };
        run();
    }, [loadSchedules]);


    const handleSubmit = async (event) => {
        event.preventDefault();
        setError("");
        setSaving(true);
        try {
            await doctorScheduleService.createMine({
                dayOfWeek: Number(form.dayOfWeek),
                startTime: form.startTime,
                endTime: form.endTime,
                durationMinutes: Number(form.durationMinutes),
                session: form.session || null,
                maxPatients: Number(form.maxPatients),
                isActive: true,
            });
            setForm(initialForm);
            await loadSchedules();
        } catch (err) {
            setError(err.response?.data?.message || "Không thể đăng ký lịch làm việc.");
        } finally {
            setSaving(false);
        }
    };

    const handleCancel = async (scheduleId) => {
        if (!window.confirm("Hủy lịch làm việc này? Lịch hẹn đã đặt sẽ được giữ nguyên.")) {
            return;
        }
        setError("");
        try {
            await doctorScheduleService.cancelMine(scheduleId);
            await loadSchedules();
        } catch (err) {
            setError(err.response?.data?.message || "Không thể hủy lịch làm việc.");
        }
    };

    return (
        <>
            <div className="mb-4">
                <h1 className="h3 fw-bold mb-1">Lịch làm việc</h1>
                <p className="text-secondary mb-0">Đăng ký lịch định kỳ theo ngày trong tuần và theo dõi trạng thái.</p>
            </div>
            {error && <div className="alert alert-danger">{error}</div>}

            <form className="bg-white border rounded p-3 p-lg-4 mb-4" onSubmit={handleSubmit}>
                <h2 className="h5 fw-bold mb-3">Đăng ký lịch</h2>
                <div className="row g-3 align-items-end">
                    <div className="col-sm-6 col-xl-2">
                        <label className="form-label" htmlFor="scheduleDay">Ngày</label>
                        <AppSelect id="scheduleDay" value={form.dayOfWeek} onChange={(event) => setForm({ ...form, dayOfWeek: event.target.value })}>
                            {days.map((day, index) => <option key={day} value={index}>{day}</option>)}
                        </AppSelect>
                    </div>
                    <div className="col-sm-6 col-xl-2">
                        <label className="form-label" htmlFor="scheduleStart">Bắt đầu</label>
                        <input id="scheduleStart" type="time" className="form-control" value={form.startTime} onChange={(event) => setForm({ ...form, startTime: event.target.value })} required />
                    </div>
                    <div className="col-sm-6 col-xl-2">
                        <label className="form-label" htmlFor="scheduleEnd">Kết thúc</label>
                        <input id="scheduleEnd" type="time" className="form-control" value={form.endTime} onChange={(event) => setForm({ ...form, endTime: event.target.value })} required />
                    </div>
                    <div className="col-sm-6 col-xl-2">
                        <label className="form-label" htmlFor="scheduleDuration">Thời lượng/lượt (phút)</label>
                        <input id="scheduleDuration" type="number" min="1" max="480" className="form-control" value={form.durationMinutes} onChange={(event) => setForm({ ...form, durationMinutes: event.target.value })} required />
                    </div>
                    <div className="col-sm-6 col-xl-2">
                        <label className="form-label" htmlFor="scheduleSession">Ca</label>
                        <input id="scheduleSession" className="form-control" value={form.session} onChange={(event) => setForm({ ...form, session: event.target.value })} maxLength={50} />
                    </div>
                    <div className="col-sm-6 col-xl-2">
                        <label className="form-label" htmlFor="scheduleCapacity">Bệnh nhân tối đa</label>
                        <input id="scheduleCapacity" type="number" min="1" max="1000" className="form-control" value={form.maxPatients} onChange={(event) => setForm({ ...form, maxPatients: event.target.value })} required />
                    </div>
                    <div className="col-sm-6 col-xl-2">
                        <button className="btn btn-primary w-100" type="submit" disabled={saving}>{saving ? "Đang lưu..." : "Đăng ký"}</button>
                    </div>
                </div>
            </form>

            <section className="bg-white border rounded">
                <div className="p-3 border-bottom"><h2 className="h5 fw-bold mb-0">Lịch đã đăng ký</h2></div>
                {loading ? (
                    <div className="text-center py-5"><div className="spinner-border text-primary" role="status" /></div>
                ) : schedules.length === 0 ? (
                    <p className="text-secondary text-center py-5 mb-0">Bạn chưa đăng ký lịch làm việc.</p>
                ) : (
                    <div className="table-responsive">
                        <table className="table align-middle mb-0">
                            <thead className="table-light"><tr><th className="ps-3">Ngày</th><th>Thời gian</th><th>Thời lượng/lượt</th><th>Ca</th><th>Số bệnh nhân tối đa</th><th>Trạng thái</th><th className="text-end pe-3">Thao tác</th></tr></thead>
                            <tbody>
                                {schedules.map((schedule) => (
                                    <tr key={schedule.scheduleId}>
                                        <td className="ps-3">{days[schedule.dayOfWeek]}</td>
                                        <td>{schedule.startTime.slice(0, 5)} - {schedule.endTime.slice(0, 5)}</td>
                                        <td>{schedule.durationMinutes} phút</td>
                                        <td>{schedule.session || "Chưa đặt tên"}</td>
                                        <td>{schedule.maxPatients}</td>
                                        <td>
                                            <span className={`badge ${schedule.status === "Approved" ? "bg-success-subtle text-success" : schedule.status === "Pending" ? "bg-warning-subtle text-warning-emphasis" : schedule.status === "Rejected" ? "bg-danger-subtle text-danger" : "bg-secondary-subtle text-secondary"}`}>
                                                {schedule.status === "Approved" ? "Đã duyệt" : schedule.status === "Pending" ? "Chờ duyệt" : schedule.status === "Rejected" ? "Từ chối" : "Đã hủy"}
                                            </span>
                                            {schedule.rejectionReason && <div className="small text-danger mt-1">{schedule.rejectionReason}</div>}
                                        </td>
                                        <td className="text-end pe-3">
                                            {["Pending", "Approved"].includes(schedule.status) && <button className="btn btn-sm btn-outline-danger" type="button" onClick={() => handleCancel(schedule.scheduleId)}>Hủy lịch</button>}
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

export default DoctorSchedulesPage;