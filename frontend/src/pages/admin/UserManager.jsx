import { useEffect, useState } from "react";

import {
    Search,
    Lock,
    Unlock,
    Edit,
    Trash2,
    X,
    UserPlus,
} from "lucide-react";

import adminService from "../../services/adminService";

import "../../styles/admin/user-manager.css";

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

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    const [showModal, setShowModal] = useState(false);

    const [editingUser, setEditingUser] = useState(null);

    const [formData, setFormData] = useState(emptyForm);

    const [saving, setSaving] = useState(false);

    const [formError, setFormError] = useState("");

    useEffect(() => {
        loadUsers();
    }, []);

    // =========================
    // LOAD USERS
    // =========================

    const loadUsers = async () => {
        try {
            setLoading(true);
            setError("");

            const data = await adminService.getUsers();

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
    };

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
            setFormError("Username không được để trống.");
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
    // DELETE
    // =========================

    const handleDelete = async (user) => {
        const userId =
            user.userId ??
            user.id;

        const confirmed = window.confirm(
            `Bạn có chắc muốn xóa tài khoản "${user.username}" không?`
        );

        if (!confirmed) return;

        try {
            await adminService.deleteUser(userId);

            await loadUsers();
        } catch (err) {
            console.error(err);

            setError(
                err.response?.data?.message ||
                    "Không thể xóa người dùng."
            );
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

            default:
                return "role-default";
        }
    };

    const getRoleName = (role) => {
        switch (
            role?.toString().toUpperCase()
        ) {
            case "ADMIN":
                return "ADMIN";

            case "DOCTOR":
                return "DOCTOR";

            case "PATIENT":
                return "PATIENT";

            default:
                return role || "USER";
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

    return (
        <div className="user-manager">

            {/* =========================
                HEADER
            ========================= */}

            <div className="d-flex justify-content-between align-items-center mb-4">

                <div>
                    <h2 className="fw-bold mb-1">
                        Quản lý người dùng
                    </h2>

                    <p className="text-muted mb-0">
                        Quản lý tài khoản và phân quyền
                        người dùng.
                    </p>
                </div>

                <button
                    className="btn btn-primary rounded-pill px-4 d-flex align-items-center gap-2"
                    onClick={openCreateModal}
                >
                    <UserPlus size={18} />

                    Thêm người dùng
                </button>
            </div>

            {/* =========================
                ERROR
            ========================= */}

            {error && (
                <div className="alert alert-danger d-flex justify-content-between align-items-center">
                    <span>{error}</span>

                    <button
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

            <div className="card border-0 modern-shadow rounded-4">

                <div className="card-body">

                    {/* SEARCH */}

                    <div className="position-relative mb-4">
                        <input
                            type="text"
                            className="form-control user-search"
                            placeholder="Tìm username, email, họ tên..."
                            value={search}
                            onChange={(e) =>
                                setSearch(
                                    e.target.value
                                )
                            }
                        />
                    </div>

                    {/* TABLE */}

                    {loading ? (
                        <div className="text-center py-5">
                            <div className="spinner-border text-primary" />
                        </div>
                    ) : (
                        <div className="table-responsive">

                            <table className="table align-middle">

                                <thead>
                                    <tr>
                                        <th>User</th>
                                        <th>Email</th>
                                        <th>Role</th>
                                        <th>Trạng thái</th>

                                        <th className="text-end">
                                            Thao tác
                                        </th>
                                    </tr>
                                </thead>

                                <tbody>

                                    {filteredUsers.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan="5"
                                                className="text-center py-5 text-muted"
                                            >
                                                Không tìm thấy
                                                người dùng.
                                            </td>
                                        </tr>
                                    ) : (
                                        filteredUsers.map(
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

                                                            <div className="fw-semibold">
                                                                {
                                                                    user.fullName
                                                                }
                                                            </div>

                                                            <small className="text-muted">
                                                                @
                                                                {
                                                                    user.username
                                                                }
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
                                                                        className="user-action-btn"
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
                                                                        className="user-action-btn"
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

                                                                {/* DELETE */}

                                                                {/* <button
                                                                    className="user-action-btn delete-btn"
                                                                    title="Xóa người dùng"
                                                                    onClick={() =>
                                                                        handleDelete(
                                                                            user
                                                                        )
                                                                    }
                                                                >
                                                                    <Trash2
                                                                        size={
                                                                            16
                                                                        }
                                                                    />
                                                                </button> */}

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

                </div>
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

                    <div className="user-modal">

                        {/* MODAL HEADER */}

                        <div className="user-modal-header">

                            <div>
                                <h4>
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
                                            Username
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
                                            placeholder="Nhập username"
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
                                            Role
                                            <span className="required">
                                                *
                                            </span>
                                        </label>

                                        <select
                                            name="role"
                                            className="form-select"
                                            value={
                                                formData.role
                                            }
                                            onChange={
                                                handleChange
                                            }
                                        >
                                            <option value="PATIENT">
                                                PATIENT
                                            </option>

                                            <option value="DOCTOR">
                                                DOCTOR
                                            </option>

                                            <option value="ADMIN">
                                                ADMIN
                                            </option>
                                        </select>

                                        <div
                                            className={`selected-role ${getRoleClass(
                                                formData.role
                                            )}`}
                                        >
                                            Role đang chọn:{" "}
                                            {
                                                formData.role
                                            }
                                        </div>

                                    </div>

                                    {/* GENDER */}

                                    <div className="col-md-6">

                                        <label className="form-label">
                                            Giới tính
                                        </label>

                                        <select
                                            name="gender"
                                            className="form-select"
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
                                        </select>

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