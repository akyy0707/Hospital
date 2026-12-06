import { useCallback, useEffect, useState } from "react";

import {
    Lock,
    Unlock,
    Edit,
    X,
    UserPlus,
    Search,
    Users,
    UserRoundCheck,
    UserRoundX,
} from "lucide-react";

import adminService from "../../services/adminService";

import "../../styles/admin/user-manager.css";
import AppSelect from "../../components/AppSelect";
import Pagination from "../../components/Pagination";

const PAGE_SIZE = 10;

const emptyForm = {
    username: "",
    email: "",
    fullName: "",
    phone: "",
    address: "",
    gender: "",
    role: "PATIENT",
    password: "",
    isActive: true,
};

function UserManager() {
    const [users, setUsers] = useState([]);

    const [search, setSearch] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(PAGE_SIZE);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    const [showModal, setShowModal] = useState(false);

    const [editingUser, setEditingUser] = useState(null);

    const [formData, setFormData] = useState(emptyForm);

    const [saving, setSaving] = useState(false);

    const [formError, setFormError] = useState("");
    const [roleOptions, setRoleOptions] = useState([]);

    const visibleRoleOptions = roleOptions.filter(
        (role) => role.roleName !== "DOCTOR" || (editingUser && formData.role === "DOCTOR")
    );

    // =========================
    // LOAD USERS
    // =========================

    const loadUsers = useCallback(async () => {
        try {
            const data = await adminService.getUsers();

            setError("");
            setUsers(
                Array.isArray(data)
                    ? data
                    : data.items ?? []
            );
        } catch (err) {
            console.error(err);

            setError(
                err.response?.data?.message ||
                    "Không thể tải danh sách người dùng."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        // Initial account loading is an external synchronization.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        loadUsers();
    }, [loadUsers]);

    // Danh sách vai trò lấy từ backend (gồm vai trò tự tạo trên màn hình phân quyền).
    useEffect(() => {
        let active = true;
        adminService.getRoles()
            .then((data) => { if (active) setRoleOptions(Array.isArray(data) ? data : []); })
            .catch(() => {});
        return () => { active = false; };
    }, []);

    // =========================
    // LOCK / UNLOCK
    // =========================

    const handleLock = async (userId) => {
        try {
            await adminService.lockUser(userId);
            await loadUsers();
        } catch (error) {
            console.error(error);

            setError(
                error.response?.data?.message ||
                    "Không thể khóa tài khoản."
            );
        }
    };

    const handleUnlock = async (userId) => {
        try {
            await adminService.unlockUser(userId);
            await loadUsers();
        } catch (error) {
            console.error(error);

            setError(
                error.response?.data?.message ||
                    "Không thể mở khóa tài khoản."
            );
        }
    };

    // =========================
    // OPEN CREATE MODAL
    // =========================

    const openCreateModal = () => {
        setEditingUser(null);

        setFormData({
            ...emptyForm,
        });

        setFormError("");

        setShowModal(true);
    };

    // =========================
    // OPEN EDIT MODAL
    // =========================

    const openEditModal = (user) => {
        setEditingUser(user);

        setFormData({
            username: user.username || "",
            email: user.email || "",
            fullName: user.fullName || "",
            phone: user.phone || "",
            address: user.address || "",
            gender: user.gender || "",
            role:
                typeof user.roles === "string"
                    ? user.roles
                    : user.roles?.[0] || "PATIENT",
            password: "",
            isActive:
                user.isActive !== undefined
                    ? user.isActive
                    : true,
        });

        setFormError("");

        setShowModal(true);
    };

    // =========================
    // CLOSE MODAL
    // =========================

    const closeModal = () => {
        if (saving) return;

        setShowModal(false);

        setEditingUser(null);

        setFormData({
            ...emptyForm,
        });

        setFormError("");
    };

    // =========================
    // HANDLE INPUT
    // =========================

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]:
                type === "checkbox"
                    ? checked
                    : value,
        }));
    };

    // =========================
    // SAVE USER
    // =========================

    const handleSubmit = async (e) => {
        e.preventDefault();

        setFormError("");

        if (!formData.username.trim()) {
            setFormError("Tên đăng nhập không được để trống.");
            return;
        }

        if (!formData.email.trim()) {
            setFormError("Email không được để trống.");
            return;
        }

        if (!formData.fullName.trim()) {
            setFormError("Họ tên không được để trống.");
            return;
        }

        if (!editingUser && !formData.password.trim()) {
            setFormError("Mật khẩu không được để trống.");
            return;
        }

        try {
            setSaving(true);

            if (editingUser) {
                // =========================
                // UPDATE
                // =========================

                const userId =
                    editingUser.userId ??
                    editingUser.id;

                await adminService.updateUser(
                    userId,
                    {
                        username: formData.username,
                        email: formData.email,
                        fullName: formData.fullName,
                        phone: formData.phone,
                        address: formData.address,
                        gender: formData.gender,
                        role: formData.role,
                        isActive: formData.isActive,

                        // Chỉ gửi password nếu admin nhập
                        ...(formData.password
                            ? {
                                  password:
                                      formData.password,
                              }
                            : {}),
                    }
                );
            } else {
                // =========================
                // CREATE
                // =========================

                await adminService.createUser({
                    username: formData.username,
                    email: formData.email,
                    fullName: formData.fullName,
                    phone: formData.phone,
                    address: formData.address,
                    gender: formData.gender,
                    role: formData.role,
                    password: formData.password,
                    isActive: formData.isActive,
                });
            }

            closeModal();

            await loadUsers();
        } catch (err) {
            console.error(err);

            setFormError(
                err.response?.data?.message ||
                    "Không thể lưu người dùng."
            );
        } finally {
            setSaving(false);
        }
    };

    // =========================
    // ROLE
    // =========================

    const getRoleClass = (role) => {
        switch (
            role?.toString().toUpperCase()
        ) {
            case "ADMIN":
                return "role-admin";

            case "DOCTOR":
                return "role-doctor";

            case "PATIENT":
                return "role-patient";

            case "PHARMACIST":
                return "role-pharmacist";

            case "CASHIER":
                return "role-cashier";
            case "RECEPTIONIST":
                return "role-receptionist";
            case "NURSE":
                return "role-nurse";
            case "TECHNICIAN":
                return "role-technician";
            case "ACCOUNTANT":
                return "role-accountant";
            case "HR_MANAGER":
                return "role-hr";

            default:
                return "role-default";
        }
    };

    const getRoleName = (role, description) => {
        switch (
            role?.toString().toUpperCase()
        ) {
            case "ADMIN":
                return "Quản trị viên";

            case "DOCTOR":
                return "Bác sĩ";

            case "PATIENT":
                return "Bệnh nhân";

            case "PHARMACIST":
                return "Dược sĩ";

            case "CASHIER":
                return "Thu ngân";
            case "RECEPTIONIST":
                return "Lễ tân";
            case "NURSE":
                return "Điều dưỡng";
            case "TECHNICIAN":
                return "Kỹ thuật viên";
            case "ACCOUNTANT":
                return "Kế toán trưởng";
            case "HR_MANAGER":
                return "Trưởng phòng nhân sự";

            default:
                return description
                    || roleOptions.find((item) => item.roleName === role)?.description
                    || role
                    || "Người dùng";
        }
    };

    // =========================
    // FILTER
    // =========================

    const filteredUsers = users.filter(
        (user) => {
            const keyword =
                search.toLowerCase();

            return (
                user.username
                    ?.toLowerCase()
                    .includes(keyword) ||
                user.email
                    ?.toLowerCase()
                    .includes(keyword) ||
                user.fullName
                    ?.toLowerCase()
                    .includes(keyword)
            );
        }
    );
    const totalPages = Math.max(1, Math.ceil(filteredUsers.length / pageSize));
    const displayPage = Math.min(currentPage, Math.max(totalPages, 1));
    const pageUsers = filteredUsers.slice(
        (displayPage - 1) * pageSize,
        displayPage * pageSize
    );

    return (
        <div className="user-manager">

            {/* =========================
                HEADER
            ========================= */}

            <div className="user-manager-header">

                <div>
                    <span className="user-manager-eyebrow">QUẢN TRỊ HỆ THỐNG</span>
                    <h2>
                        Quản lý người dùng
                    </h2>

                    <p>
                        Quản lý tài khoản, vai trò và trạng thái truy cập.
                    </p>
                </div>

                <button
                    type="button"
                    className="user-manager-create"
                    onClick={openCreateModal}
                >
                    <UserPlus size={18} /> Thêm người dùng
                </button>
            </div>

            <div className="user-manager-stats">
                <article className="user-stat-card">
                    <span className="user-stat-icon user-stat-icon--total"><Users size={20} /></span>
                    <div><strong>{users.length}</strong><span>Tổng người dùng</span></div>
                </article>
                <article className="user-stat-card">
                    <span className="user-stat-icon user-stat-icon--active"><UserRoundCheck size={20} /></span>
                    <div><strong>{users.filter((user) => user.isActive).length}</strong><span>Đang hoạt động</span></div>
                </article>
                <article className="user-stat-card">
                    <span className="user-stat-icon user-stat-icon--locked"><UserRoundX size={20} /></span>
                    <div><strong>{users.filter((user) => !user.isActive).length}</strong><span>Đã khóa</span></div>
                </article>
            </div>

            {/* =========================
                ERROR
            ========================= */}

            {error && (
                <div className="alert alert-danger d-flex justify-content-between align-items-center">
                    <span>{error}</span>

                    <button
                        type="button"
                        className="btn-close"
                        onClick={() =>
                            setError("")
                        }
                    />
                </div>
            )}

            {/* =========================
                USER TABLE
            ========================= */}

            <div className="user-manager-panel">

                <div className="user-manager-panel-heading">
                    <div>
                        <h3>Danh sách tài khoản</h3>
                        <p>{filteredUsers.length} kết quả</p>
                    </div>

                    {/* SEARCH */}

                    <label className="user-search-wrap">
                        <Search size={18} aria-hidden="true" />
                        <input
                            type="text"
                            className="form-control user-search"
                            placeholder="Tìm theo tên, tên đăng nhập hoặc email..."
                            aria-label="Tìm người dùng"
                            value={search}
                            onChange={(e) => {
                                setSearch(e.target.value);
                                setCurrentPage(1);
                            }}
                        />
                    </label>
                </div>

                    {/* TABLE */}

                    {loading ? (
                        <div className="user-manager-loading" role="status">
                            <div className="spinner-border text-primary" />
                            <span>Đang tải danh sách người dùng...</span>
                        </div>
                    ) : (
                        <div className="table-responsive user-manager-table-wrap">

                            <table className="table align-middle user-manager-table">

                                <thead>
                                    <tr>
                                        <th>Người dùng</th>
                                        <th>Email</th>
                                        <th>Vai trò</th>
                                        <th>Trạng thái</th>

                                        <th className="text-end user-actions-heading">
                                            Thao tác
                                        </th>
                                    </tr>
                                </thead>

                                <tbody>

                                    {filteredUsers.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan="5"
                                                className="user-manager-empty"
                                            >
                                                Không tìm thấy người dùng phù hợp.
                                            </td>
                                        </tr>
                                    ) : (
                                        pageUsers.map(
                                            (user) => {

                                                const role =
                                                    typeof user.roles ===
                                                    "string"
                                                        ? user.roles
                                                        : user.roles?.[0];

                                                const userId =
                                                    user.userId ??
                                                    user.id;

                                                return (
                                                    <tr
                                                        key={
                                                            userId
                                                        }
                                                    >

                                                        {/* USER */}

                                                        <td>

                                                            <div className="user-name">
                                                                {
                                                                    user.fullName
                                                                }
                                                            </div>

                                                            <small className="user-username">
                                                                @{user.username}
                                                            </small>

                                                        </td>

                                                        {/* EMAIL */}

                                                        <td>
                                                            {
                                                                user.email
                                                            }
                                                        </td>

                                                        {/* ROLE */}

                                                        <td>

                                                            <span
                                                                className={`role-badge ${getRoleClass(
                                                                    role
                                                                )}`}
                                                            >
                                                                {
                                                                    getRoleName(
                                                                        role
                                                                    )
                                                                }
                                                            </span>

                                                        </td>

                                                        {/* STATUS */}

                                                        <td>

                                                            {user.isActive ? (
                                                                <span className="status-badge status-active">
                                                                    Hoạt động
                                                                </span>
                                                            ) : (
                                                                <span className="status-badge status-locked">
                                                                    Đã khóa
                                                                </span>
                                                            )}

                                                        </td>

                                                        {/* ACTION */}

                                                        <td className="text-end">

                                                            <div className="d-flex justify-content-end gap-2">

                                                                {/* EDIT */}

                                                                <button
                                                                    className="user-action-btn edit-btn"
                                                                    title="Sửa người dùng"
                                                                    onClick={() =>
                                                                        openEditModal(
                                                                            user
                                                                        )
                                                                    }
                                                                >
                                                                    <Edit
                                                                        size={
                                                                            16
                                                                        }
                                                                    />
                                                                </button>

                                                                {/* LOCK */}

                                                                {user.isActive ? (
                                                                    <button
                                                                        className="user-action-btn lock-btn"
                                                                        type="button"
                                                                        title="Khóa tài khoản"
                                                                        onClick={() =>
                                                                            handleLock(
                                                                                userId
                                                                            )
                                                                        }
                                                                    >
                                                                        <Lock
                                                                            size={
                                                                                16
                                                                            }
                                                                        />
                                                                    </button>
                                                                ) : (
                                                                    <button
                                                                        className="user-action-btn unlock-btn"
                                                                        type="button"
                                                                        title="Mở khóa tài khoản"
                                                                        onClick={() =>
                                                                            handleUnlock(
                                                                                userId
                                                                            )
                                                                        }
                                                                    >
                                                                        <Unlock
                                                                            size={
                                                                                16
                                                                            }
                                                                        />
                                                                    </button>
                                                                )}


                                                            </div>

                                                        </td>

                                                    </tr>
                                                );
                                            }
                                        )
                                    )}

                                </tbody>

                            </table>

                        </div>
                    )}

                    {!loading && filteredUsers.length > 0 && (
                        <div className="px-4 pb-4">
                            <Pagination
                                totalItems={filteredUsers.length}
                                page={displayPage}
                                pageSize={pageSize}
                                onPageChange={setCurrentPage}
                                onPageSizeChange={setPageSize}
                                label="người dùng"
                            />
                        </div>
                    )}
                </div>

            {/* =========================
                CREATE / EDIT MODAL
            ========================= */}

            {showModal && (
                <div
                    className="user-modal-overlay"
                    onMouseDown={(e) => {
                        if (
                            e.target ===
                            e.currentTarget
                        ) {
                            closeModal();
                        }
                    }}
                >

                    <div className="user-modal" role="dialog" aria-modal="true" aria-labelledby="user-modal-title">

                        {/* MODAL HEADER */}

                        <div className="user-modal-header">

                            <div>
                                <h4 id="user-modal-title">
                                    {editingUser
                                        ? "Sửa người dùng"
                                        : "Thêm người dùng"}
                                </h4>

                                <p>
                                    {editingUser
                                        ? "Cập nhật thông tin tài khoản."
                                        : "Tạo tài khoản người dùng mới."}
                                </p>
                            </div>

                            <button
                                type="button"
                                className="modal-close-btn"
                                onClick={
                                    closeModal
                                }
                            >
                                <X size={20} />
                            </button>

                        </div>

                        {/* FORM ERROR */}

                        {formError && (
                            <div className="alert alert-danger mx-4 mt-3 mb-0">
                                {formError}
                            </div>
                        )}

                        {/* FORM */}

                        <form
                            onSubmit={
                                handleSubmit
                            }
                        >

                            <div className="user-modal-body">

                                <div className="row g-3">

                                    {/* USERNAME */}

                                    <div className="col-md-6">

                                        <label className="form-label">
                                            Tên đăng nhập
                                            <span className="required">
                                                *
                                            </span>
                                        </label>

                                        <input
                                            type="text"
                                            name="username"
                                            className="form-control"
                                            value={
                                                formData.username
                                            }
                                            onChange={
                                                handleChange
                                            }
                                            disabled={
                                                !!editingUser
                                            }
                                            placeholder="Nhập tên đăng nhập"
                                        />

                                    </div>

                                    {/* EMAIL */}

                                    <div className="col-md-6">

                                        <label className="form-label">
                                            Email
                                            <span className="required">
                                                *
                                            </span>
                                        </label>

                                        <input
                                            type="email"
                                            name="email"
                                            className="form-control"
                                            value={
                                                formData.email
                                            }
                                            onChange={
                                                handleChange
                                            }
                                            placeholder="example@gmail.com"
                                        />

                                    </div>

                                    {/* FULL NAME */}

                                    <div className="col-md-6">

                                        <label className="form-label">
                                            Họ và tên
                                            <span className="required">
                                                *
                                            </span>
                                        </label>

                                        <input
                                            type="text"
                                            name="fullName"
                                            className="form-control"
                                            value={
                                                formData.fullName
                                            }
                                            onChange={
                                                handleChange
                                            }
                                            placeholder="Nguyễn Văn A"
                                        />

                                    </div>

                                    {/* PHONE */}

                                    <div className="col-md-6">

                                        <label className="form-label">
                                            Số điện thoại
                                        </label>

                                        <input
                                            type="text"
                                            name="phone"
                                            className="form-control"
                                            value={
                                                formData.phone
                                            }
                                            onChange={
                                                handleChange
                                            }
                                            placeholder="0901234567"
                                        />

                                    </div>

                                    {/* ROLE */}

                                    <div className="col-md-6">

                                        <label className="form-label">
                                            Vai trò
                                            <span className="required">
                                                *
                                            </span>
                                        </label>

                                        <AppSelect
                                            name="role"
                                            value={
                                                formData.role
                                            }
                                            onChange={
                                                handleChange
                                            }
                                        >
                                            {roleOptions.length === 0 && <option value={formData.role}>{getRoleName(formData.role)}</option>}
                                            {visibleRoleOptions.map((role) => (
                                                <option key={role.roleId} value={role.roleName}>
                                                    {getRoleName(role.roleName, role.description)}
                                                </option>
                                            ))}
                                        </AppSelect>

                                        {!editingUser && (
                                            <small className="form-text text-muted">
                                                Tạo tài khoản bác sĩ tại mục Bác sĩ để hệ thống tạo kèm hồ sơ bác sĩ.
                                            </small>
                                        )}

                                        <div
                                            className={`selected-role ${getRoleClass(
                                                formData.role
                                            )}`}
                                        >
                                            Vai trò đang chọn: {getRoleName(formData.role)}
                                        </div>

                                    </div>

                                    {/* GENDER */}

                                    <div className="col-md-6">

                                        <label className="form-label">
                                            Giới tính
                                        </label>

                                        <AppSelect
                                            name="gender"
                                            value={
                                                formData.gender
                                            }
                                            onChange={
                                                handleChange
                                            }
                                        >
                                            <option value="">
                                                Chọn giới tính
                                            </option>

                                            <option value="MALE">
                                                Nam
                                            </option>

                                            <option value="FEMALE">
                                                Nữ
                                            </option>

                                            <option value="OTHER">
                                                Khác
                                            </option>
                                        </AppSelect>

                                    </div>

                                    {/* ADDRESS */}

                                    <div className="col-12">

                                        <label className="form-label">
                                            Địa chỉ
                                        </label>

                                        <input
                                            type="text"
                                            name="address"
                                            className="form-control"
                                            value={
                                                formData.address
                                            }
                                            onChange={
                                                handleChange
                                            }
                                            placeholder="Nhập địa chỉ"
                                        />

                                    </div>

                                    {/* PASSWORD */}

                                    <div className="col-md-8">

                                        <label className="form-label">
                                            {editingUser
                                                ? "Mật khẩu mới"
                                                : "Mật khẩu"}

                                            {!editingUser && (
                                                <span className="required">
                                                    *
                                                </span>
                                            )}
                                        </label>

                                        <input
                                            type="password"
                                            name="password"
                                            className="form-control"
                                            value={
                                                formData.password
                                            }
                                            onChange={
                                                handleChange
                                            }
                                            placeholder={
                                                editingUser
                                                    ? "Để trống nếu không đổi"
                                                    : "Nhập mật khẩu"
                                            }
                                        />

                                    </div>

                                    {/* ACTIVE */}

                                    <div className="col-md-4">

                                        <label className="form-label">
                                            Trạng thái
                                        </label>

                                        <div className="form-check form-switch mt-2">

                                            <input
                                                className="form-check-input"
                                                type="checkbox"
                                                name="isActive"
                                                checked={
                                                    formData.isActive
                                                }
                                                onChange={
                                                    handleChange
                                                }
                                            />

                                            <label className="form-check-label">
                                                {formData.isActive
                                                    ? "Hoạt động"
                                                    : "Đã khóa"}
                                            </label>

                                        </div>

                                    </div>

                                </div>

                            </div>

                            {/* FOOTER */}

                            <div className="user-modal-footer">

                                <button
                                    type="button"
                                    className="btn btn-light rounded-pill px-4"
                                    onClick={
                                        closeModal
                                    }
                                    disabled={saving}
                                >
                                    Hủy
                                </button>

                                <button
                                    type="submit"
                                    className="btn btn-primary rounded-pill px-4"
                                    disabled={saving}
                                >
                                    {saving ? (
                                        <>
                                            <span className="spinner-border spinner-border-sm me-2" />

                                            Đang lưu...
                                        </>
                                    ) : editingUser ? (
                                        "Lưu thay đổi"
                                    ) : (
                                        "Tạo người dùng"
                                    )}
                                </button>

                            </div>

                        </form>

                    </div>

                </div>
            )}

        </div>
    );
}

export default UserManager;