import { useEffect, useState } from "react";

import {
    Search,
    Lock,
    Unlock,
    Edit,
    Trash2,
} from "lucide-react";

import adminService from "../../services/adminService";

import "../../styles/admin/user-manager.css";

function UserManager() {
    const [users, setUsers] = useState([]);

    const [search, setSearch] = useState("");

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    useEffect(() => {
        loadUsers();
    }, []);

    const loadUsers = async () => {
        try {
            setLoading(true);

            const data =
                await adminService.getUsers();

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

    const handleLock = async (userId) => {
    try {
        await adminService.lockUser(userId);
        await loadUsers();
    } catch (error) {
        console.error(error);
    }
};

const handleUnlock = async (userId) => {
    try {
        await adminService.unlockUser(userId);
        await loadUsers();
    } catch (error) {
        console.error(error);
    }
};

    const filteredUsers = users.filter((user) => {
        const keyword = search.toLowerCase();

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
    });

    return (
        <div>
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

                <button className="btn btn-primary rounded-pill px-4">
                    + Thêm người dùng
                </button>
            </div>

            {error && (
                <div className="alert alert-danger">
                    {error}
                </div>
            )}

            <div className="card border-0 modern-shadow rounded-4">
                <div className="card-body">
                    <div className="position-relative mb-4">
                        <Search
                            size={18}
                            className="user-search-icon"
                        />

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
                                    {filteredUsers.map(
                                        (user) => (
                                            <tr
                                                key={
                                                    user.id
                                                }
                                            >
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

                                                <td>
                                                    {
                                                        user.email
                                                    }
                                                </td>

                                                <td>
                                                    <span className="badge bg-primary">
                                                        {user.role ||
                                                            "User"}
                                                    </span>
                                                </td>

                                                <td>
                                                    {user.isActive ? (
                                                        <span className="badge bg-success">
                                                            Hoạt
                                                            động
                                                        </span>
                                                    ) : (
                                                        <span className="badge bg-danger">
                                                            Đã khóa
                                                        </span>
                                                    )}
                                                </td>

                                                <td className="text-end">
                                                    <div className="d-flex justify-content-end gap-2">
                                                        <button className="btn btn-sm btn-light">
                                                            <Edit
                                                                size={
                                                                    16
                                                                }
                                                            />
                                                        </button>

                                                        {user.isActive ? (
                                                            <button className="btn btn-sm btn-light" onClick={() => handleLock(user.userId)}>
                                                                <Lock size={16}/>
                                                            </button>
                                                        ) : (
                                                            <button className="btn btn-sm btn-light" onClick={() => handleUnlock(user.userId)}>
                                                                <Unlock size={16}/>
                                                            </button>
                                                        )}

                                                        <button className="btn btn-sm btn-light text-danger">
                                                            <Trash2
                                                                size={
                                                                    16
                                                                }
                                                            />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        )
                                    )}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default UserManager;
