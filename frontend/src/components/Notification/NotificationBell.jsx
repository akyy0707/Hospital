import React, { useState } from "react";
import { useNotifications } from "../../context/NotificationContext";
import NotificationDropdown from "./NotificationDropdown";

const NotificationBell = () => {
    const {
        unreadCount,
        connected,
    } = useNotifications();

    const [open, setOpen] = useState(false);

    return (
        <div
            style={{
                position: "relative",
                display: "inline-block",
            }}
        >
            <button
                onClick={() => setOpen(!open)}
                style={{
                    position: "relative",
                    border: "none",
                    background: "transparent",
                    cursor: "pointer",
                    fontSize: "24px",
                }}
            >
                🔔

                {unreadCount > 0 && (
                    <span
                        style={{
                            position: "absolute",
                            top: "-5px",
                            right: "-8px",
                            background: "red",
                            color: "white",
                            borderRadius: "50%",
                            minWidth: "20px",
                            height: "20px",
                            fontSize: "12px",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontWeight: "bold",
                        }}
                    >
                        {unreadCount > 99
                            ? "99+"
                            : unreadCount}
                    </span>
                )}
            </button>

            {!connected && (
                <span
                    style={{
                        position: "absolute",
                        bottom: "0",
                        right: "0",
                        width: "8px",
                        height: "8px",
                        borderRadius: "50%",
                        background: "gray",
                    }}
                />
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