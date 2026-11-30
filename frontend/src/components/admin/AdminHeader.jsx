import { useEffect, useRef, useState } from "react";
import {
    ChevronDown,
    LayoutDashboard,
    LogOut,
    Menu,
    Search,
    Users,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import "../../styles/admin/admin-header.css";
import NotificationBell from "../Notification/NotificationBell";

function readUser() {
    try {
        return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
        return null;
    }
}

function getInitials(name) {
    return name
        .trim()
        .split(/\s+/)
        .slice(-2)
        .map((part) => part[0])
        .join("")
        .toUpperCase() || "A";
}

function AdminHeader({ onMenuClick }) {
    const navigate = useNavigate();
    const accountRef = useRef(null);
    const [user, setUser] = useState(readUser);
    const [accountOpen, setAccountOpen] = useState(false);
    const displayName = user?.fullName || user?.FullName || "Quản trị viên";
    const username = user?.username || user?.Username || user?.email || "";

    useEffect(() => {
        const syncUser = () => setUser(readUser());
        const closeOnOutsideClick = (event) => {
            if (!accountRef.current?.contains(event.target)) {
                setAccountOpen(false);
            }
        };
        const closeOnEscape = (event) => {
            if (event.key === "Escape") setAccountOpen(false);
        };

        window.addEventListener("auth-changed", syncUser);
        window.addEventListener("storage", syncUser);
        document.addEventListener("mousedown", closeOnOutsideClick);
        document.addEventListener("keydown", closeOnEscape);

        return () => {
            window.removeEventListener("auth-changed", syncUser);
            window.removeEventListener("storage", syncUser);
            document.removeEventListener("mousedown", closeOnOutsideClick);
            document.removeEventListener("keydown", closeOnEscape);
        };
    }, []);

    function signOut() {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        window.dispatchEvent(new Event("auth-changed"));
        setAccountOpen(false);
        navigate("/login", { replace: true });
    }

    function goTo(path) {
        setAccountOpen(false);
        navigate(path);
    }

    return (
        <header className="admin-header bg-white px-4 py-3 d-flex align-items-center justify-content-between border-bottom sticky-top z-3">
            <div className="d-flex align-items-center gap-3 w-50">
                <button
                    className="btn btn-light d-lg-none p-2 border-0"
                    onClick={onMenuClick}
                    aria-label="Mở menu điều hướng"
                >
                    <Menu size={24} />
                </button>

                <div className="position-relative w-100 d-none d-md-block">
                    <div className="search-icon-wrapper">
                        <Search size={18} />
                    </div>
                    <input
                        type="text"
                        className="form-control rounded-pill search-bar"
                        placeholder="Tìm kiếm bệnh nhân, bác sĩ..."
                    />
                </div>
            </div>

            <div className="d-flex align-items-center gap-3 gap-md-4">
                <NotificationBell />

                <div className="admin-account" ref={accountRef}>
                    <button
                        type="button"
                        className="admin-account-trigger"
                        onClick={() => setAccountOpen((open) => !open)}
                        aria-expanded={accountOpen}
                        aria-haspopup="menu"
                        aria-label="Mở menu tài khoản quản trị"
                    >
                        <span className="admin-account-avatar" aria-hidden="true">
                            {getInitials(displayName)}
                        </span>
                        <span className="admin-account-trigger-copy">
                            <strong>{displayName}</strong>
                            <small>Quản trị viên</small>
                        </span>
                        <ChevronDown size={16} aria-hidden="true" />
                    </button>

                    {accountOpen && (
                        <div className="admin-account-menu" role="menu">
                            <div className="admin-account-menu-heading">
                                <span className="admin-account-avatar admin-account-avatar--large" aria-hidden="true">
                                    {getInitials(displayName)}
                                </span>
                                <span>
                                    <strong>{displayName}</strong>
                                    {username && <small>{username}</small>}
                                    <span className="admin-account-role">Quản trị viên</span>
                                </span>
                            </div>

                            <div className="admin-account-menu-links">
                                <button type="button" role="menuitem" onClick={() => goTo("/admin")}>
                                    <LayoutDashboard size={17} />
                                    Tổng quan
                                </button>
                                <button type="button" role="menuitem" onClick={() => goTo("/admin/users")}>
                                    <Users size={17} />
                                    Quản lý người dùng
                                </button>
                            </div>

                            <button
                                type="button"
                                className="admin-account-signout"
                                role="menuitem"
                                onClick={signOut}
                            >
                                <LogOut size={17} />
                                Đăng xuất
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
}

export default AdminHeader;
