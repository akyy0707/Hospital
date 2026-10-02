import { useEffect, useState } from "react";
import appointmentSlotService from "../../services/appointmentSlotService";
import doctorScheduleService from "../../services/doctorScheduleService";

const emptyForm = {
    scheduleId: "",
    slotDate: "",
    startTime: "",
    endTime: "",
    maxPatients: 1,
    status: "Available",
};

function AppointmentSlotsPage() {
    const [slots, setSlots] = useState([]);
    const [schedules, setSchedules] = useState([]);
    const [form, setForm] = useState(emptyForm);
    const [editingSlotId, setEditingSlotId] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const loadData = async () => {
        try {
            setError("");
            const [slotData, scheduleData] = await Promise.all([
                appointmentSlotService.getAll(),
                doctorScheduleService.getAll(),
            ]);
            setSlots(slotData);
            setSchedules(scheduleData);
        } catch (err) {
            setError(err.response?.data?.message || "Không thể tải dữ liệu appointment slot.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    const approvedSchedules = schedules.filter(
        (schedule) => schedule.status === "Approved" && schedule.isActive
    );

    const handleScheduleChange = (event) => {
        const scheduleId = event.target.value;
        const schedule = approvedSchedules.find((item) => String(item.scheduleId) === scheduleId);
        setForm((current) => ({
            ...current,
            scheduleId,
            startTime: schedule?.startTime?.slice(0, 5) || current.startTime,
            endTime: schedule?.endTime?.slice(0, 5) || current.endTime,
        }));
    };

    const handleEdit = (slot) => {
        setEditingSlotId(slot.slotId);
        setForm({
            scheduleId: String(slot.scheduleId),
            slotDate: new Date(slot.slotDate).toISOString().slice(0, 10),
            startTime: slot.startTime.slice(0, 5),
            endTime: slot.endTime.slice(0, 5),
            maxPatients: slot.maxPatients,
            status: slot.status === "Unavailable" ? "Unavailable" : "Available",
        });
        setError("");
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setSaving(true);
        setError("");

        try {
            if (editingSlotId) {
                await appointmentSlotService.update(editingSlotId, {
                    slotDate: form.slotDate,
                    startTime: form.startTime,
                    endTime: form.endTime,
                    maxPatients: Number(form.maxPatients),
                    status: form.status,
                });
            } else {
                await appointmentSlotService.create({
                    scheduleId: Number(form.scheduleId),
                    slotDate: form.slotDate,
                    startTime: form.startTime,
                    endTime: form.endTime,
                    maxPatients: Number(form.maxPatients),
                });
            }

            setEditingSlotId(null);
            setForm(emptyForm);
            await loadData();
        } catch (err) {
            setError(err.response?.data?.message || "Không thể lưu appointment slot.");
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (slot) => {
        if (!window.confirm(`Xóa slot ngày ${new Date(slot.slotDate).toLocaleDateString("vi-VN")}?`)) {
            return;
        }

        try {
            await appointmentSlotService.delete(slot.slotId);
            await loadData();
        } catch (err) {
            setError(err.response?.data?.message || "Không thể xóa slot.");
        }
    };

    const cancelEdit = () => {
        setEditingSlotId(null);
        setForm(emptyForm);
    };

    return (
        <main className="container-fluid bg-light py-4">
            <div className="container">
                <div className="mb-4">
                    <h1 className="h3 fw-bold mb-1">Quản lý AppointmentSlot</h1>
                    <p className="text-muted mb-0">Tạo và quản lý các khung giờ đặt khám thuộc lịch đã duyệt.</p>
                </div>
                {error && <div className="alert alert-danger">{error}</div>}

                <form className="card border-0 shadow-sm mb-4" onSubmit={handleSubmit}>
                    <div className="card-body p-4">
                        <h2 className="h5 fw-bold mb-3">{editingSlotId ? "Sửa slot" : "Tạo slot"}</h2>
                        <div className="row g-3 align-items-end">
                            <div className="col-md-6 col-xl-3">
                                <label className="form-label" htmlFor="slotSchedule">Lịch đã duyệt</label>
                                <select id="slotSchedule" className="form-select" value={form.scheduleId} onChange={handleScheduleChange} required disabled={Boolean(editingSlotId)}>
                                    <option value="">Chọn lịch bác sĩ</option>
                                    {(editingSlotId ? schedules : approvedSchedules).map((schedule) => (
                                        <option key={schedule.scheduleId} value={schedule.scheduleId}>
                                            {schedule.doctorName || `Bác sĩ #${schedule.doctorId}`} · Thứ {schedule.dayOfWeek === 0 ? "CN" : schedule.dayOfWeek + 1} · {schedule.startTime.slice(0, 5)}-{schedule.endTime.slice(0, 5)}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="col-sm-6 col-xl-2">
                                <label className="form-label" htmlFor="slotDate">Ngày khám</label>
                                <input id="slotDate" type="date" className="form-control" value={form.slotDate} onChange={(event) => setForm({ ...form, slotDate: event.target.value })} required />
                            </div>
                            <div className="col-sm-6 col-xl-2">
                                <label className="form-label" htmlFor="slotStart">Bắt đầu</label>
                                <input id="slotStart" type="time" className="form-control" value={form.startTime} onChange={(event) => setForm({ ...form, startTime: event.target.value })} required />
                            </div>
                            <div className="col-sm-6 col-xl-2">
                                <label className="form-label" htmlFor="slotEnd">Kết thúc</label>
                                <input id="slotEnd" type="time" className="form-control" value={form.endTime} onChange={(event) => setForm({ ...form, endTime: event.target.value })} required />
                            </div>
                            <div className="col-sm-6 col-xl-1">
                                <label className="form-label" htmlFor="slotCapacity">Sức chứa</label>
                                <input id="slotCapacity" type="number" min="1" max="1000" className="form-control" value={form.maxPatients} onChange={(event) => setForm({ ...form, maxPatients: event.target.value })} required />
                            </div>
                            {editingSlotId && (
                                <div className="col-sm-6 col-xl-2">
                                    <label className="form-label" htmlFor="slotStatus">Trạng thái</label>
                                    <select id="slotStatus" className="form-select" value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
                                        <option value="Available">Đang nhận đặt</option>
                                        <option value="Unavailable">Ngừng nhận đặt</option>
                                    </select>
                                </div>
                            )}
                            <div className="col-12 d-flex gap-2">
                                <button type="submit" className="btn btn-primary" disabled={saving || (!editingSlotId && approvedSchedules.length === 0)}>{saving ? "Đang lưu..." : editingSlotId ? "Lưu thay đổi" : "Tạo slot"}</button>
                                {editingSlotId && <button type="button" className="btn btn-outline-secondary" onClick={cancelEdit}>Hủy sửa</button>}
                            </div>
                        </div>
                        {!editingSlotId && approvedSchedules.length === 0 && <p className="small text-secondary mt-3 mb-0">Chưa có lịch bác sĩ được duyệt để tạo slot.</p>}
                    </div>
                </form>

                <section className="card border-0 shadow-sm">
                    <div className="card-header bg-white py-3"><h2 className="h5 fw-bold mb-0">Danh sách slot</h2></div>
                    {loading ? (
                        <div className="text-center py-5"><div className="spinner-border text-primary" role="status" /></div>
                    ) : slots.length === 0 ? (
                        <p className="text-center text-secondary py-5 mb-0">Chưa có appointment slot.</p>
                    ) : (
                        <div className="table-responsive">
                            <table className="table table-hover align-middle mb-0">
                                <thead className="table-light"><tr><th className="ps-3">Ngày</th><th>Bác sĩ</th><th>Khung giờ</th><th>Đã đặt</th><th>Trạng thái</th><th className="text-end pe-3">Thao tác</th></tr></thead>
                                <tbody>
                                    {slots.map((slot) => (
                                        <tr key={slot.slotId}>
                                            <td className="ps-3">{new Date(slot.slotDate).toLocaleDateString("vi-VN")}</td>
                                            <td>{slot.doctorName}<div className="small text-secondary">{slot.doctorCode}</div></td>
                                            <td>{slot.startTime.slice(0, 5)} - {slot.endTime.slice(0, 5)}</td>
                                            <td>{slot.bookedCount}/{slot.maxPatients}</td>
                                            <td><span className={`badge ${slot.status === "Available" ? "bg-success-subtle text-success" : slot.status === "Full" ? "bg-warning-subtle text-warning-emphasis" : "bg-secondary-subtle text-secondary"}`}>{slot.status === "Available" ? "Đang nhận đặt" : slot.status === "Full" ? "Đã đầy" : "Ngừng nhận đặt"}</span></td>
                                            <td className="text-end pe-3">
                                                <div className="btn-group btn-group-sm">
                                                    <button type="button" className="btn btn-outline-primary" onClick={() => handleEdit(slot)}>Sửa</button>
                                                    <button type="button" className="btn btn-outline-danger" onClick={() => handleDelete(slot)}>Xóa</button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            </div>
        </main>
    );
}

export default AppointmentSlotsPage;