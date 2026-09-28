import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
    getAllUsers,
    changeUserRole,
    setUserStatus,
} from "../services/adminService";

import "./AdminDashboard.css";

const ROLES = [
    "PATIENT",
    "DOCTOR",
    "ADMIN",
];

function AdminDashboard() {
    const navigate = useNavigate();

    const [users, setUsers] = useState([]);
    const [selectedRoles, setSelectedRoles] = useState({});

    const [search, setSearch] = useState("");

    const [loading, setLoading] = useState(true);
    const [updatingUserId, setUpdatingUserId] = useState(null);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    // =========================
    // Kiểm tra quyền Admin
    // =========================
    useEffect(() => {
        const userString = localStorage.getItem("user");

        if (!userString) {
            navigate("/login");
            return;
        }

        try {
            const currentUser = JSON.parse(userString);

            const role =
                currentUser?.role ||
                currentUser?.roles?.[0];

            if (role !== "ADMIN") {
                navigate("/");
            }
        } catch {
            localStorage.removeItem("user");
            localStorage.removeItem("token");

            navigate("/login");
        }
    }, [navigate]);

    // =========================
    // Load users
    // =========================
    useEffect(() => {
        loadUsers();
    }, []);

    async function loadUsers() {
        try {
            setLoading(true);
            setError("");

            const data = await getAllUsers();

            setUsers(data || []);

            const roles = {};

            (data || []).forEach((user) => {
                roles[user.userId] =
                    user.roles?.[0] || "PATIENT";
            });

            setSelectedRoles(roles);

        } catch (err) {
            setError(
                err.message ||
                "Không thể tải danh sách người dùng."
            );
        } finally {
            setLoading(false);
        }
    }

    // =========================
    // Search
    // =========================
    const filteredUsers = useMemo(() => {
        const keyword = search
            .trim()
            .toLowerCase();

        if (!keyword) {
            return users;
        }

        return users.filter((user) =>
            user.username?.toLowerCase().includes(keyword) ||
            user.email?.toLowerCase().includes(keyword) ||
            user.fullName?.toLowerCase().includes(keyword)
        );
    }, [users, search]);

    // =========================
    // Select role
    // =========================
    function handleRoleChange(userId, role) {
        setSelectedRoles((prev) => ({
            ...prev,
            [userId]: role,
        }));
    }

    // =========================
    // Update role
    // =========================
    async function handleUpdateRole(user) {
        const newRole =
            selectedRoles[user.userId];

        const currentRole =
            user.roles?.[0] || "PATIENT";

        if (!newRole) {
            return;
        }

        if (newRole === currentRole) {
            setSuccess(
                `${user.username} đang có role ${currentRole}.`
            );

            setTimeout(() => {
                setSuccess("");
            }, 2000);

            return;
        }

        const confirmed = window.confirm(
            `Bạn có chắc muốn đổi role của ${user.username} từ ${currentRole} thành ${newRole}?`
        );

        if (!confirmed) {
            setSelectedRoles((prev) => ({
                ...prev,
                [user.userId]: currentRole,
            }));

            return;
        }

        try {
            setUpdatingUserId(user.userId);
            setError("");
            setSuccess("");

            await changeUserRole(
                user.userId,
                newRole
            );

            // Cập nhật trực tiếp UI
            setUsers((prevUsers) =>
                prevUsers.map((item) => {
                    if (item.userId !== user.userId) {
                        return item;
                    }

                    return {
                        ...item,
                        roles: [newRole],
                    };
                })
            );

            setSuccess(
                `Đã cập nhật role của ${user.username} thành ${newRole}.`
            );

        } catch (err) {
            // Rollback dropdown
            setSelectedRoles((prev) => ({
                ...prev,
                [user.userId]: currentRole,
            }));

            setError(
                err.message ||
                "Không thể cập nhật role."
            );

        } finally {
            setUpdatingUserId(null);
        }
    }

    // =========================
    // Lock / Unlock
    // =========================
    async function handleToggleStatus(user) {
        const newStatus = !user.isActive;

        const action = newStatus
            ? "mở khóa"
            : "khóa";

        const confirmed = window.confirm(
            `Bạn có chắc muốn ${action} tài khoản ${user.username}?`
        );

        if (!confirmed) {
            return;
        }

        try {
            setUpdatingUserId(user.userId);
            setError("");
            setSuccess("");

            await setUserStatus(
                user.userId,
                newStatus
            );

            setUsers((prevUsers) =>
                prevUsers.map((item) => {
                    if (item.userId !== user.userId) {
                        return item;
                    }

                    return {
                        ...item,
                        isActive: newStatus,
                    };
                })
            );

            setSuccess(
                `Đã ${action} tài khoản ${user.username}.`
            );

        } catch (err) {
            setError(
                err.message ||
                `Không thể ${action} tài khoản.`
            );
        } finally {
            setUpdatingUserId(null);
        }
    }

    return (
        <div className="admin-page">

            {/* Header */}
            <header className="admin-header">

                <div>
                    <h1>Admin Dashboard</h1>
                    <p>
                        Quản lý tài khoản và phân quyền người dùng
                    </p>
                </div>

                <button
                    className="refresh-button"
                    onClick={loadUsers}
                    disabled={loading}
                >
                    ↻ Làm mới
                </button>

            </header>

            {/* Messages */}
            {error && (
                <div className="admin-message admin-error">
                    {error}
                </div>
            )}

            {success && (
                <div className="admin-message admin-success">
                    {success}
                </div>
            )}

            {/* Statistics */}
            <div className="admin-stats">

                <div className="stat-card">
                    <span className="stat-label">
                        Tổng người dùng
                    </span>

                    <strong>
                        {users.length}
                    </strong>
                </div>

                <div className="stat-card">
                    <span className="stat-label">
                        Admin
                    </span>

                    <strong>
                        {
                            users.filter((user) =>
                                user.roles?.includes("ADMIN")
                            ).length
                        }
                    </strong>
                </div>

                <div className="stat-card">
                    <span className="stat-label">
                        Doctor
                    </span>

                    <strong>
                        {
                            users.filter((user) =>
                                user.roles?.includes("DOCTOR")
                            ).length
                        }
                    </strong>
                </div>

                <div className="stat-card">
                    <span className="stat-label">
                        Patient
                    </span>

                    <strong>
                        {
                            users.filter((user) =>
                                user.roles?.includes("PATIENT")
                            ).length
                        }
                    </strong>
                </div>

            </div>

            {/* User management */}
            <section className="admin-card">

                <div className="section-header">

                    <div>
                        <h2>Quản lý người dùng</h2>

                        <p>
                            Thay đổi quyền truy cập cho tài khoản
                        </p>
                    </div>

                    <input
                        type="text"
                        className="search-input"
                        placeholder="Tìm username, email, họ tên..."
                        value={search}
                        onChange={(e) =>
                            setSearch(e.target.value)
                        }
                    />

                </div>

                {loading ? (
                    <div className="loading">
                        Đang tải danh sách người dùng...
                    </div>
                ) : filteredUsers.length === 0 ? (
                    <div className="empty">
                        Không tìm thấy người dùng.
                    </div>
                ) : (
                    <div className="table-wrapper">

                        <table className="user-table">

                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Người dùng</th>
                                    <th>Email</th>
                                    <th>Role hiện tại</th>
                                    <th>Role mới</th>
                                    <th>Trạng thái</th>
                                    <th>Thao tác</th>
                                </tr>
                            </thead>

                            <tbody>

                                {filteredUsers.map((user) => {

                                    const currentRole =
                                        user.roles?.[0] ||
                                        "PATIENT";

                                    const selectedRole =
                                        selectedRoles[user.userId] ||
                                        currentRole;

                                    const isUpdating =
                                        updatingUserId ===
                                        user.userId;

                                    return (
                                        <tr
                                            key={user.userId}
                                        >

                                            <td>
                                                #{user.userId}
                                            </td>

                                            <td>
                                                <div className="user-info">

                                                    <div className="avatar">
                                                        {user.fullName
                                                            ?.charAt(0)
                                                            ?.toUpperCase() ||
                                                            "U"}
                                                    </div>

                                                    <div>
                                                        <strong>
                                                            {user.fullName}
                                                        </strong>

                                                        <span>
                                                            @{user.username}
                                                        </span>
                                                    </div>

                                                </div>
                                            </td>

                                            <td>
                                                {user.email}
                                            </td>

                                            <td>
                                                <span
                                                    className={`role-badge role-${currentRole.toLowerCase()}`}
                                                >
                                                    {currentRole}
                                                </span>
                                            </td>

                                            <td>

                                                <select
                                                    value={selectedRole}
                                                    onChange={(e) =>
                                                        handleRoleChange(
                                                            user.userId,
                                                            e.target.value
                                                        )
                                                    }
                                                    disabled={isUpdating}
                                                    className="role-select"
                                                >
                                                    {ROLES.map(
                                                        (role) => (
                                                            <option
                                                                key={role}
                                                                value={role}
                                                            >
                                                                {role}
                                                            </option>
                                                        )
                                                    )}
                                                </select>

                                            </td>

                                            <td>

                                                <span
                                                    className={
                                                        user.isActive
                                                            ? "status-active"
                                                            : "status-locked"
                                                    }
                                                >
                                                    {user.isActive
                                                        ? "Đang hoạt động"
                                                        : "Đã khóa"}
                                                </span>

                                            </td>

                                            <td>

                                                <div className="action-buttons">

                                                    <button
                                                        className="update-role-button"
                                                        disabled={
                                                            isUpdating ||
                                                            selectedRole ===
                                                                currentRole
                                                        }
                                                        onClick={() =>
                                                            handleUpdateRole(
                                                                user
                                                            )
                                                        }
                                                    >
                                                        {isUpdating
                                                            ? "Đang xử lý..."
                                                            : "Cập nhật role"}
                                                    </button>

                                                    <button
                                                        className={
                                                            user.isActive
                                                                ? "lock-button"
                                                                : "unlock-button"
                                                        }
                                                        disabled={
                                                            isUpdating
                                                        }
                                                        onClick={() =>
                                                            handleToggleStatus(
                                                                user
                                                            )
                                                        }
                                                    >
                                                        {user.isActive
                                                            ? "Khóa"
                                                            : "Mở khóa"}
                                                    </button>

                                                </div>

                                            </td>

                                        </tr>
                                    );
                                })}

                            </tbody>

                        </table>

                    </div>
                )}

            </section>

        </div>
    );
}

export default AdminDashboard;