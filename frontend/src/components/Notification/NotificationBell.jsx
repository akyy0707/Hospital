import React, { useState } from "react";
import { Bell } from "lucide-react";
import { useNotifications } from "../../context/NotificationContext";
import NotificationDropdown from "./NotificationDropdown";

const NotificationBell = () => {
    const {
        unreadCount,
        connected,
    } = useNotifications();

    const [open, setOpen] = useState(false);

    return (
        <div className="notification-anchor">
            <button
                type="button"
                onClick={() => setOpen(!open)}
                className="header-icon-button notification-trigger"
                aria-label={unreadCount ? `${unreadCount} thông báo chưa đọc` : "Thông báo"}
                aria-expanded={open}
                aria-haspopup="dialog"
            >
                <Bell size={20} aria-hidden="true" />

                {unreadCount > 0 && (
                    <span className="notification-count">
                        {unreadCount > 99
                            ? "99+"
                            : unreadCount}
                    </span>
                )}
            </button>

            {!connected && (
                <span className="notification-connection" title="Thông báo realtime chưa kết nối" />
            )}

            {open && (
                <NotificationDropdown
                    onClose={() => setOpen(false)}
                />
            )}
        </div>
    );
};

export default NotificationBell;