import { useCallback, useEffect, useState } from "react";
import { Lock, Unlock, UserPlus } from "lucide-react";
import departmentHeadService from "../../../services/departmentHeadService";
import AppSelect from "../../../components/AppSelect";
import Pagination from "../../../components/Pagination";

const ROLE_LABEL = {
    RECEPTIONIST: "Lễ tân",
    NURSE: "Điều dưỡng",
    TECHNICIAN: "Kỹ thuật viên",
    PHARMACIST: "Dược sĩ",
    CASHIER: "Thu ngân",
    ACCOUNTANT: "Kế toán",
};

const emptyForm = { username: "", email: "", password: "", fullName: "", phone: "", role: "RECEPTIONIST" };

/** Trang trưởng phòng nhân sự: quản lý tài khoản nhân viên hành chính / hỗ trợ. */
export default function StaffAccountsTab() {
    const [staff, setStaff] = useState([]);
    const [roles, setRoles] = useState(Object.keys(ROLE_LABEL));
    const [form, setForm] = useState(emptyForm);
    const [showForm, setShowForm] = useState(false);
    const [search, setSearch] = useState("");
    const [roleFilter, setRoleFilter] = useState("All");
    const [statusFilter, setStatusFilter] = useState("All");
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [busyId, setBusyId] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const load = useCallback(async () => {
        try {
            const data = await departmentHeadService.getStaff();
            setStaff(data.staff || []);
            if (data.manageableRoles?.length) setRoles(data.manageableRoles);
        } catch (err) {
            setError(err?.response?.data?.message || "Không tải được danh sách nhân viên.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const run = async () => {
            await load();
        };
        run();
    }, [load]);

    const run = async (id, action, message) => {
        setBusyId(id);
        setError("");
        setNotice("");
        try {
            await action();
            setNotice(message);
            await load();
        } catch (err) {
            setError(err?.response?.data?.message || "Không thực hiện được thao tác.");
        } finally {
            setBusyId(null);
        }
    };

    const create = (event) => {
        event.preventDefault();
        run("new", async () => {
            await departmentHeadService.createStaff({ ...form, phone: form.phone || null });
            setForm(emptyForm);
            setShowForm(false);
        }, "Đã tạo tài khoản nhân viên.");
    };

    const keyword = search.trim().toLowerCase();
    const visible = staff.filter((user) =>
        (!keyword ||
            user.fullName.toLowerCase().includes(keyword) ||
            user.username.toLowerCase().includes(keyword) ||
            user.email.toLowerCase().includes(keyword)) &&
        (roleFilter === "All" || (user.roles || []).includes(roleFilter)) &&
        (statusFilter === "All" || (statusFilter === "Active" ? user.isActive : !user.isActive)));
    const totalPages = Math.max(1, Math.ceil(visible.length / pageSize));
    const currentPage = Math.min(page, totalPages);
    const pageRows = visible.slice((currentPage - 1) * pageSize, currentPage * pageSize);

    return (
        <div>
            <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
                <div>
                    <h2 className="h5 fw-bold mb-1">Nhân sự</h2>
                    <p className="text-secondary mb-0">
                        Tài khoản nhân viên hành chính và hỗ trợ. Tài khoản quản trị, bác sĩ và bệnh nhân do quản trị viên quản lý.
                    </p>
                </div>
                <button type="button" className="btn btn-primary" onClick={() => setShowForm((value) => !value)} aria-expanded={showForm}>
                    <UserPlus size={16} className="me-1" aria-hidden="true" /> Thêm nhân viên
                </button>
            </div>

            {error && <div className="alert alert-danger">{error}</div>}
            {notice && <div className="alert alert-success">{notice}</div>}

            {showForm && (
                <form className="card border-0 shadow-sm mb-4" onSubmit={create}>
                    <div className="card-body row g-3">
                        <div className="col-md-4"><label className="form-label" htmlFor="hr-fullname">Họ tên</label><input id="hr-fullname" className="form-control" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required maxLength={100} /></div>
                        <div className="col-md-4"><label className="form-label" htmlFor="hr-username">Tên đăng nhập</label><input id="hr-username" className="form-control" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} required maxLength={50} autoComplete="off" /></div>
                        <div className="col-md-4"><label className="form-label" htmlFor="hr-email">Email</label><input id="hr-email" type="email" className="form-control" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></div>
                        <div className="col-md-4"><label className="form-label" htmlFor="hr-phone">Số điện thoại</label><input id="hr-phone" className="form-control" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} maxLength={20} /></div>
                        <div className="col-md-4"><label className="form-label" htmlFor="hr-password">Mật khẩu ban đầu</label><input id="hr-password" type="password" className="form-control" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required minLength={6} autoComplete="new-password" /></div>
                        <div className="col-md-4">
                            <label className="form-label" htmlFor="hr-role">Vai trò</label>
                            <AppSelect id="hr-role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                                {roles.map((role) => <option key={role} value={role}>{ROLE_LABEL[role] || role}</option>)}
                            </AppSelect>
                        </div>
                        <div className="col-12 d-flex gap-2">
                            <button type="submit" className="btn btn-success" disabled={busyId === "new"}>Tạo tài khoản</button>
                            <button type="button" className="btn btn-light" onClick={() => setShowForm(false)}>Hủy</button>
                        </div>
                    </div>
                </form>
            )}

            <section className="card border-0 shadow-sm">
                <div className="card-body">
                    <div className="d-flex flex-wrap gap-2 mb-3">
                        <input className="form-control w-auto" placeholder="Tìm theo tên, tên đăng nhập, email" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} aria-label="Tìm nhân viên" />
                        <select className="form-select w-auto" aria-label="Lọc nhân viên theo vai trò" value={roleFilter} onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }}>
                            <option value="All">Tất cả vai trò</option>
                            {roles.map((role) => <option key={role} value={role}>{ROLE_LABEL[role] || role}</option>)}
                        </select>
                        <select className="form-select w-auto" aria-label="Lọc nhân viên theo trạng thái" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
                            <option value="All">Tất cả trạng thái</option>
                            <option value="Active">Đang hoạt động</option>
                            <option value="Inactive">Đã khóa</option>
                        </select>
                    </div>
                    {loading ? (
                        <div className="text-center py-5"><div className="spinner-border text-primary" role="status" /></div>
                    ) : (
                        <div className="table-responsive">
                            <table className="table align-middle mb-0">
                                <thead className="table-light"><tr><th>Nhân viên</th><th>Liên hệ</th><th>Vai trò</th><th>Trạng thái</th><th /></tr></thead>
                                <tbody>
                                    {visible.length === 0 ? (
                                        <tr><td colSpan="5" className="text-center text-secondary py-4">Không có nhân viên.</td></tr>
                                    ) : pageRows.map((user) => {
                                        const role = user.roles?.[0] || "";
                                        return (
                                            <tr key={user.userId}>
                                                <td><strong>{user.fullName}</strong><div className="small text-secondary">{user.username}</div></td>
                                                <td><div>{user.email}</div><div className="small text-secondary">{user.phone || "—"}</div></td>
                                                <td>
                                                    <AppSelect compact
                                                        value={role}
                                                        disabled={busyId === user.userId}
                                                        aria-label={`Vai trò của ${user.fullName}`}
                                                        onChange={(e) => run(
                                                            user.userId,
                                                            () => departmentHeadService.changeStaffRole(user.userId, e.target.value),
                                                            `Đã đổi vai trò của ${user.fullName}.`,
                                                        )}
                                                    >
                                                        {roles.map((r) => <option key={r} value={r}>{ROLE_LABEL[r] || r}</option>)}
                                                    </AppSelect>
                                                </td>
                                                <td>
                                                    <span className={`badge ${user.isActive ? "text-bg-success" : "text-bg-secondary"}`}>
                                                        {user.isActive ? "Đang hoạt động" : "Đã khóa"}
                                                    </span>
                                                </td>
                                                <td className="text-end">
                                                    <button
                                                        type="button"
                                                        className={`btn btn-sm ${user.isActive ? "btn-outline-danger" : "btn-outline-success"}`}
                                                        disabled={busyId === user.userId}
                                                        onClick={() => run(
                                                            user.userId,
                                                            () => departmentHeadService.setStaffStatus(user.userId, !user.isActive),
                                                            user.isActive ? `Đã khóa ${user.fullName}.` : `Đã mở khóa ${user.fullName}.`,
                                                        )}
                                                    >
                                                        {user.isActive
                                                            ? <><Lock size={14} className="me-1" aria-hidden="true" />Khóa</>
                                                            : <><Unlock size={14} className="me-1" aria-hidden="true" />Mở khóa</>}
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                    {!loading && (
                        <Pagination
                            totalItems={visible.length}
                            page={currentPage}
                            pageSize={pageSize}
                            onPageChange={setPage}
                            onPageSizeChange={setPageSize}
                            label="nhân viên"
                        />
                    )}
                </div>
            </section>
        </div>
    );
}
