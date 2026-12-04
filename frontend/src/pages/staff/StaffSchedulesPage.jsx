import { useCallback, useEffect, useMemo, useState } from "react";
import AppSelect from "../../components/AppSelect";
import staffScheduleService from "../../services/staffScheduleService";
import { getApiErrorMessage } from "../../services/api";
import { PERMISSIONS, hasPermission } from "../../utils/permissions";
import Pagination from "../../components/Pagination";

const ROLE_LABEL = {
    DOCTOR: "Bác sĩ",
    NURSE: "Điều dưỡng",
    RECEPTIONIST: "Lễ tân",
    TECHNICIAN: "Kỹ thuật viên",
    PHARMACIST: "Dược sĩ",
    CASHIER: "Thu ngân",
    ACCOUNTANT: "Kế toán",
};

const today = () => {
    const date = new Date();
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

const newAssignment = () => ({
    staffUserId: "",
    workDate: today(),
    startTime: "08:00",
    endTime: "16:00",
    workArea: "",
    taskDetails: "",
    staffNote: "",
});

const formatTime = (value) => String(value || "").slice(0, 5);
const formatDate = (value) => value ? new Date(`${value}T00:00:00`).toLocaleDateString("vi-VN") : "—";
const statusText = { Pending: "Chờ duyệt", Approved: "Đã duyệt", Rejected: "Từ chối", Cancelled: "Đã hủy" };
const statusClass = {
    Pending: "text-bg-warning",
    Approved: "text-bg-success",
    Rejected: "text-bg-danger",
    Cancelled: "text-bg-secondary",
};

function ScheduleFormFields({ value, onChange, assignees, showStaff = false, requireAssignment = false, idPrefix }) {
    const set = (key, next) => onChange({ ...value, [key]: next });
    const id = (name) => `${idPrefix}-${name}`;
    return (
        <div className="row g-3">
            {showStaff && (
                <div className="col-md-4">
                    <label className="form-label" htmlFor={id("staff")}>Nhân viên</label>
                    <AppSelect id={id("staff")} value={value.staffUserId} onChange={(event) => set("staffUserId", event.target.value)} required>
                        <option value="">Chọn nhân viên</option>
                        {assignees.map((staff) => (
                            <option key={staff.userId} value={staff.userId}>
                                {staff.fullName} · {staff.roles.map((role) => ROLE_LABEL[role] || role).join(", ")}
                            </option>
                        ))}
                    </AppSelect>
                </div>
            )}
            <div className="col-md-3">
                <label className="form-label" htmlFor={id("date")}>Ngày làm</label>
                <input id={id("date")} type="date" className="form-control" value={value.workDate} onChange={(event) => set("workDate", event.target.value)} required />
            </div>
            <div className="col-md-2">
                <label className="form-label" htmlFor={id("start")}>Bắt đầu</label>
                <input id={id("start")} type="time" className="form-control" value={formatTime(value.startTime)} onChange={(event) => set("startTime", event.target.value)} required />
            </div>
            <div className="col-md-2">
                <label className="form-label" htmlFor={id("end")}>Kết thúc</label>
                <input id={id("end")} type="time" className="form-control" value={formatTime(value.endTime)} onChange={(event) => set("endTime", event.target.value)} required />
            </div>
            <div className="col-md-5">
                <label className="form-label" htmlFor={id("area")}>Khu vực / khoa</label>
                <input id={id("area")} className="form-control" maxLength={150} value={value.workArea || ""} onChange={(event) => set("workArea", event.target.value)} placeholder="Ví dụ: Khoa Nội - khu A" required={requireAssignment} />
            </div>
            <div className="col-md-7">
                <label className="form-label" htmlFor={id("task")}>Chi tiết công việc</label>
                <textarea id={id("task")} className="form-control" rows="2" maxLength={1000} value={value.taskDetails || ""} onChange={(event) => set("taskDetails", event.target.value)} placeholder="Mô tả nhiệm vụ trong ca" required={requireAssignment} />
            </div>
            <div className="col-12">
                <label className="form-label" htmlFor={id("note")}>Ghi chú của nhân viên</label>
                <input id={id("note")} className="form-control" maxLength={500} value={value.staffNote || ""} onChange={(event) => set("staffNote", event.target.value)} />
            </div>
        </div>
    );
}

function ScheduleDetails({ schedule }) {
    return (
        <div className="small">
            <div>{formatDate(schedule.workDate)} · {formatTime(schedule.startTime)}–{formatTime(schedule.endTime)}</div>
        </div>
    );
}

export default function StaffSchedulesPage() {
    const manager = hasPermission(PERMISSIONS.STAFF_SCHEDULES_MANAGE);
    const [schedules, setSchedules] = useState([]);
    const [assignees, setAssignees] = useState([]);
    const [registration, setRegistration] = useState({ workDate: today(), startTime: "08:00", endTime: "16:00", staffNote: "" });
    const [assignment, setAssignment] = useState(newAssignment);
    const [editing, setEditing] = useState(null);
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("All");
    const [roleFilter, setRoleFilter] = useState("All");
    const [fromDate, setFromDate] = useState("");
    const [toDate, setToDate] = useState("");
    const [dateSort, setDateSort] = useState("asc");
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    const load = useCallback(async () => {
        try {
            const [rows, people] = await Promise.all([
                manager ? staffScheduleService.getAll() : staffScheduleService.getMine(),
                manager ? staffScheduleService.getAssignees() : Promise.resolve([]),
            ]);
            setSchedules(rows);
            setAssignees(people);
        } catch (err) {
            setError(getApiErrorMessage(err, "Không thể tải lịch làm việc."));
        } finally {
            setLoading(false);
        }
    }, [manager]);

    useEffect(() => {
        const run = async () => {
            await load();
        };
        run();
    }, [load]);

    const run = async (action, successMessage) => {
        setBusy(true);
        setError("");
        setNotice("");
        try {
            await action();
            setNotice(successMessage);
            setEditing(null);
            await load();
        } catch (err) {
            setError(getApiErrorMessage(err, "Không thể cập nhật lịch làm việc."));
        } finally {
            setBusy(false);
        }
    };

    const roleOptions = useMemo(
        () => [...new Set(assignees.flatMap((person) => person.roles || []))].sort(),
        [assignees],
    );
    const keyword = search.trim().toLowerCase();
    const visibleSchedules = useMemo(() => schedules
        .filter((schedule) => {
            const matchesSearch = !keyword || [
                schedule.staffName,
                schedule.username,
                schedule.workArea,
                schedule.taskDetails,
                schedule.staffNote,
            ].some((value) => value?.toLowerCase().includes(keyword));
            const matchesRole = !manager || roleFilter === "All" || (schedule.roles || []).includes(roleFilter);
            return matchesSearch &&
                matchesRole &&
                (statusFilter === "All" || schedule.status === statusFilter) &&
                (!fromDate || schedule.workDate >= fromDate) &&
                (!toDate || schedule.workDate <= toDate);
        })
        .sort((a, b) => {
            const dateOrder = dateSort === "asc"
                ? a.workDate.localeCompare(b.workDate)
                : b.workDate.localeCompare(a.workDate);
            return dateOrder || a.startTime.localeCompare(b.startTime);
        }), [schedules, keyword, manager, roleFilter, statusFilter, fromDate, toDate, dateSort]);
    const totalPages = Math.max(1, Math.ceil(visibleSchedules.length / pageSize));
    const currentPage = Math.min(page, totalPages);
    const pageSchedules = visibleSchedules.slice((currentPage - 1) * pageSize, currentPage * pageSize);

    const register = (event) => {
        event.preventDefault();
        run(() => staffScheduleService.register(registration), "Đã gửi đăng ký lịch làm việc chờ duyệt.");
    };

    const assign = (event) => {
        event.preventDefault();
        run(async () => {
            await staffScheduleService.assign({ ...assignment, staffUserId: Number(assignment.staffUserId) });
            setAssignment(newAssignment());
        }, "Đã phân công lịch trực.");
    };

    const openEdit = (schedule, action) => {
        setEditing({
            ...schedule,
            _action: action,
            staffUserId: String(schedule.staffUserId),
            startTime: formatTime(schedule.startTime),
            endTime: formatTime(schedule.endTime),
        });
    };

    const saveEdit = (event) => {
        event.preventDefault();
        const request = {
            workDate: editing.workDate,
            startTime: editing.startTime,
            endTime: editing.endTime,
            workArea: editing.workArea || null,
            taskDetails: editing.taskDetails || null,
            staffNote: editing.staffNote || null,
            hrNote: editing.hrNote || null,
        };
        if (editing._action === "approve") {
            run(() => staffScheduleService.approve(editing.staffShiftScheduleId, request), "Đã duyệt và phân công ca làm.");
        } else {
            run(() => staffScheduleService.update(editing.staffShiftScheduleId, {
                ...request,
                staffUserId: Number(editing.staffUserId),
            }), "Đã cập nhật lịch làm việc.");
        }
    };

    const reject = (schedule) => {
        const reason = window.prompt("Lý do từ chối đăng ký:");
        if (reason === null) return;
        run(() => staffScheduleService.reject(schedule.staffShiftScheduleId, reason), "Đã từ chối đăng ký lịch.");
    };

    const remove = (schedule) => {
        if (!window.confirm(`Xóa lịch làm việc của ${schedule.staffName}?`)) return;
        run(() => staffScheduleService.delete(schedule.staffShiftScheduleId), "Đã xóa lịch làm việc.");
    };

    return (
        <div>
            <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-4">
                <div>
                    <h2 className="h5 fw-bold mb-1">{manager ? "Lịch trực nhân viên" : "Lịch làm việc của tôi"}</h2>
                    <p className="text-secondary mb-0">
                        {manager
                            ? "Duyệt đăng ký, chỉnh sửa hoặc phân công khu vực và công việc cho nhân viên."
                            : "Đăng ký ca làm; lịch được duyệt sẽ hiển thị khu vực và nhiệm vụ được phân công."}
                    </p>
                </div>
            </div>
            {error && <div className="alert alert-danger" role="alert">{error}</div>}
            {notice && <div className="alert alert-success" role="status">{notice}</div>}

            {manager ? (
                <form className="card border-0 shadow-sm mb-4" onSubmit={assign}>
                    <div className="card-body">
                        <h3 className="h6 fw-bold">Tạo phân công mới</h3>
                        <ScheduleFormFields value={assignment} onChange={setAssignment} assignees={assignees} showStaff requireAssignment idPrefix="assign" />
                        <button className="btn btn-primary mt-3" type="submit" disabled={busy || assignees.length === 0}>
                            {busy ? "Đang lưu..." : "Phân công lịch"}
                        </button>
                    </div>
                </form>
            ) : (
                <form className="card border-0 shadow-sm mb-4" onSubmit={register}>
                    <div className="card-body">
                        <h3 className="h6 fw-bold">Đăng ký ca làm</h3>
                        <div className="row g-3">
                            <div className="col-md-4"><label className="form-label" htmlFor="request-date">Ngày làm</label><input id="request-date" type="date" className="form-control" value={registration.workDate} onChange={(event) => setRegistration({ ...registration, workDate: event.target.value })} required /></div>
                            <div className="col-md-3"><label className="form-label" htmlFor="request-start">Bắt đầu</label><input id="request-start" type="time" className="form-control" value={registration.startTime} onChange={(event) => setRegistration({ ...registration, startTime: event.target.value })} required /></div>
                            <div className="col-md-3"><label className="form-label" htmlFor="request-end">Kết thúc</label><input id="request-end" type="time" className="form-control" value={registration.endTime} onChange={(event) => setRegistration({ ...registration, endTime: event.target.value })} required /></div>
                            <div className="col-md-8"><label className="form-label" htmlFor="request-note">Ghi chú / nguyện vọng</label><input id="request-note" className="form-control" maxLength={500} value={registration.staffNote} onChange={(event) => setRegistration({ ...registration, staffNote: event.target.value })} /></div>
                        </div>
                        <button className="btn btn-primary mt-3" type="submit" disabled={busy}>{busy ? "Đang gửi..." : "Gửi đăng ký"}</button>
                    </div>
                </form>
            )}

            {editing && manager && (
                <form className="card border-primary mb-4" onSubmit={saveEdit}>
                    <div className="card-body">
                        <h3 className="h6 fw-bold">{editing._action === "approve" ? `Duyệt và phân công cho ${editing.staffName}` : "Điều chỉnh lịch"}</h3>
                        <ScheduleFormFields
                            value={editing}
                            onChange={setEditing}
                            assignees={assignees}
                            showStaff={editing._action === "edit"}
                            requireAssignment={editing._action === "approve" || editing.status === "Approved"}
                            idPrefix="edit"
                        />
                        <label className="form-label mt-3" htmlFor="hr-shift-note">Ghi chú phòng nhân sự</label>
                        <input id="hr-shift-note" className="form-control" maxLength={500} value={editing.hrNote || ""} onChange={(event) => setEditing({ ...editing, hrNote: event.target.value })} />
                        <div className="d-flex gap-2 mt-3">
                            <button className="btn btn-primary" type="submit" disabled={busy}>{editing._action === "approve" ? "Duyệt & lưu" : "Lưu thay đổi"}</button>
                            <button className="btn btn-outline-secondary" type="button" onClick={() => setEditing(null)}>Hủy</button>
                        </div>
                    </div>
                </form>
            )}

            <section className="card border-0 shadow-sm">
                <div className="card-body">
                    <h3 className="h6 fw-bold">Danh sách lịch làm việc</h3>
                    {loading ? (
                        <div className="text-center py-4"><div className="spinner-border text-primary" role="status" /></div>
                    ) : schedules.length === 0 ? (
                        <p className="text-secondary text-center py-4 mb-0">Chưa có lịch làm việc.</p>
                    ) : (
                        <>
                            <div className="row g-2 mb-3">
                                <div className="col-lg-3 col-md-6">
                                    <label className="visually-hidden" htmlFor="staff-schedule-search">Tìm lịch làm việc</label>
                                    <input id="staff-schedule-search" className="form-control" placeholder="Tìm nhân viên, khu vực, công việc"
                                        value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
                                </div>
                                {manager && (
                                    <div className="col-lg-2 col-md-6">
                                        <label className="visually-hidden" htmlFor="staff-schedule-role">Lọc theo vai trò</label>
                                        <AppSelect id="staff-schedule-role" value={roleFilter} onChange={(event) => { setRoleFilter(event.target.value); setPage(1); }}>
                                            <option value="All">Tất cả vai trò</option>
                                            {roleOptions.map((role) => <option key={role} value={role}>{ROLE_LABEL[role] || role}</option>)}
                                        </AppSelect>
                                    </div>
                                )}
                                <div className="col-lg-2 col-md-6">
                                    <label className="visually-hidden" htmlFor="staff-schedule-status">Lọc theo trạng thái</label>
                                    <AppSelect id="staff-schedule-status" value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }}>
                                        <option value="All">Tất cả trạng thái</option>
                                        {Object.entries(statusText).map(([status, label]) => <option key={status} value={status}>{label}</option>)}
                                    </AppSelect>
                                </div>
                                <div className="col-lg-2 col-md-6">
                                    <label className="visually-hidden" htmlFor="staff-schedule-from">Từ ngày</label>
                                    <input id="staff-schedule-from" type="date" className="form-control" aria-label="Lịch từ ngày"
                                        value={fromDate} onChange={(event) => { setFromDate(event.target.value); setPage(1); }} />
                                </div>
                                <div className="col-lg-2 col-md-6">
                                    <label className="visually-hidden" htmlFor="staff-schedule-to">Đến ngày</label>
                                    <input id="staff-schedule-to" type="date" className="form-control" aria-label="Lịch đến ngày"
                                        value={toDate} onChange={(event) => { setToDate(event.target.value); setPage(1); }} />
                                </div>
                                <div className="col-lg-1 col-md-6">
                                    <label className="visually-hidden" htmlFor="staff-schedule-sort">Sắp xếp ngày</label>
                                    <AppSelect id="staff-schedule-sort" value={dateSort} onChange={(event) => { setDateSort(event.target.value); setPage(1); }}>
                                        <option value="asc">Ngày ↑</option>
                                        <option value="desc">Ngày ↓</option>
                                    </AppSelect>
                                </div>
                            </div>
                            {visibleSchedules.length === 0 ? (
                                <p className="text-secondary text-center py-4 mb-0">Không có lịch phù hợp bộ lọc.</p>
                            ) : (
                                <>
                                    <div className="table-responsive">
                                        <table className="table align-middle">
                                            <thead className="table-light">
                                                <tr>{manager && <th>Nhân viên</th>}<th>Ca làm</th><th>Khu vực / công việc</th><th>Trạng thái</th><th className="text-end">Thao tác</th></tr>
                                            </thead>
                                            <tbody>
                                                {pageSchedules.map((schedule) => (
                                                    <tr key={schedule.staffShiftScheduleId}>
                                                        {manager && <td><strong>{schedule.staffName}</strong><div className="small text-secondary">{schedule.roles.map((role) => ROLE_LABEL[role] || role).join(", ")}</div></td>}
                                                        <td><ScheduleDetails schedule={schedule} /></td>
                                                        <td>
                                                            {schedule.workArea ? <strong>{schedule.workArea}</strong> : <span className="text-secondary">Chưa phân công</span>}
                                                            {schedule.taskDetails && <div className="small text-secondary">{schedule.taskDetails}</div>}
                                                            {schedule.staffNote && <div className="small text-secondary">Ghi chú nhân viên: {schedule.staffNote}</div>}
                                                            {schedule.hrNote && <div className="small text-danger">{schedule.hrNote}</div>}
                                                        </td>
                                                        <td><span className={`badge ${statusClass[schedule.status] || "text-bg-secondary"}`}>{statusText[schedule.status] || schedule.status}</span></td>
                                                        <td className="text-end">
                                                            {manager ? (
                                                                <div className="d-flex justify-content-end gap-2">
                                                                    {schedule.status === "Pending" && <button className="btn btn-sm btn-success" type="button" onClick={() => openEdit(schedule, "approve")}>Duyệt</button>}
                                                                    <button className="btn btn-sm btn-outline-primary" type="button" onClick={() => openEdit(schedule, "edit")}>Sửa</button>
                                                                    {schedule.status === "Pending" && <button className="btn btn-sm btn-outline-danger" type="button" onClick={() => reject(schedule)}>Từ chối</button>}
                                                                    <button className="btn btn-sm btn-outline-danger" type="button" onClick={() => remove(schedule)}>Xóa</button>
                                                                </div>
                                                            ) : schedule.status === "Pending" ? (
                                                                <button className="btn btn-sm btn-outline-danger" type="button" disabled={busy} onClick={() => run(() => staffScheduleService.cancelMine(schedule.staffShiftScheduleId), "Đã hủy đăng ký lịch.")}>Hủy đăng ký</button>
                                                            ) : null}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                    <Pagination
                                        totalItems={visibleSchedules.length}
                                        page={currentPage}
                                        pageSize={pageSize}
                                        onPageChange={setPage}
                                        onPageSizeChange={setPageSize}
                                        label="lịch làm việc"
                                    />
                                </>
                            )}
                        </>
                    )}
                </div>
            </section>
        </div>
    );
}
