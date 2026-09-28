import React from "react";
import { useNotifications } from "../../context/NotificationContext";

const NotificationDropdown = ({ onClose }) => {
    const {
        notifications,
        markAsRead,
        markAllAsRead,
        deleteNotification,
    } = useNotifications();

    const handleNotificationClick = async (
        notification
    ) => {
        if (!notification.isRead) {
            await markAsRead(
                notification.notificationId
            );
        }

        if (notification.link) {
            window.location.href =
                notification.link;
        }
    };

    return (
        <div
            style={{
                position: "absolute",
                top: "45px",
                right: "0",
                width: "380px",
                maxHeight: "500px",
                background: "white",
                border: "1px solid #ddd",
                borderRadius: "10px",
                boxShadow:
                    "0 5px 20px rgba(0,0,0,0.15)",
                zIndex: 1000,
                overflow: "hidden",
            }}
        >
            {/* HEADER */}

            <div
                style={{
                    padding: "15px",
                    borderBottom:
                        "1px solid #eee",
                    display: "flex",
                    justifyContent:
                        "space-between",
                    alignItems: "center",
                }}
            >
                <strong>
                    Thông báo
                </strong>

                <button
                    onClick={markAllAsRead}
                    style={{
                        border: "none",
                        background: "transparent",
                        color: "#1976d2",
                        cursor: "pointer",
                        fontSize: "13px",
                    }}
                >
                    Đánh dấu tất cả đã đọc
                </button>
            </div>

            {/* LIST */}

            <div
                style={{
                    maxHeight: "420px",
                    overflowY: "auto",
                }}
            >
                {notifications.length === 0 ? (
                    <div
                        style={{
                            padding: "40px 20px",
                            textAlign: "center",
                            color: "#777",
                        }}
                    >
                        Không có thông báo
                    </div>
                ) : (
                    notifications.map(
                        (notification) => (
                            <div
                                key={
                                    notification.notificationId
                                }
                                onClick={() =>
                                    handleNotificationClick(
                                        notification
                                    )
                                }
                                style={{
                                    padding: "14px",
                                    borderBottom:
                                        "1px solid #eee",
                                    cursor: "pointer",
                                    background:
                                        notification.isRead
                                            ? "white"
                                            : "#eef6ff",
                                }}
                            >
                                <div
                                    style={{
                                        display: "flex",
                                        justifyContent:
                                            "space-between",
                                        gap: "10px",
                                    }}
                                >
                                    <strong style={{color: "#555",}}>
                                        {
                                            notification.title
                                        }
                                    </strong>

                                    <button
                                        onClick={(
                                            event
                                        ) => {
                                            event.stopPropagation();

                                            deleteNotification(
                                                notification.notificationId
                                            );
                                        }}
                                        style={{
                                            border: "none",
                                            background:
                                                "transparent",
                                            cursor: "pointer",
                                        }}
                                    >
                                        ✕
                                    </button>
                                </div>

                                <div
                                    style={{
                                        marginTop:
                                            "5px",
                                        fontSize:
                                            "14px",
                                        color: "#555",
                                    }}
                                >
                                    {
                                        notification.message
                                    }
                                </div>

                                <div
                                    style={{
                                        marginTop:
                                            "7px",
                                        fontSize:
                                            "12px",
                                        color: "#999",
                                    }}
                                >
                                    {notification.createdAt
                                        ? new Date(
                                              notification.createdAt
                                          ).toLocaleString(
                                              "vi-VN"
                                          )
                                        : ""}
                                </div>
                            </div>
                        )
                    )
                )}
            </div>
        </div>
    );
};

export default NotificationDropdown;