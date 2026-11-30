import { useNotifications } from "../../context/useNotifications";
import { useNavigate } from "react-router-dom";

const NotificationDropdown = ({ onClose }) => {
    const navigate = useNavigate();
    const {
        notifications,
        markAsRead,
        markAllAsRead,
        deleteNotification,
    } = useNotifications();
    const typeLabels = {
        GENERAL: "Chung",
        APPOINTMENT: "Lịch hẹn",
        BILLING: "Viện phí",
        PRESCRIPTION: "Đơn thuốc",
        SYSTEM: "Hệ thống",
    };

    const handleNotificationClick = async (
        notification
    ) => {
        if (!notification.isRead) {
            await markAsRead(
                notification.notificationId
            );
        }

        onClose();

        if (notification.link) {
            navigate(notification.link);
        }
    };

    return (
        <div className="notification-dropdown" role="dialog" aria-label="Thông báo">
            {/* HEADER */}

            <div className="notification-dropdown-header">
                <strong>
                    Thông báo
                </strong>

                <button
                    type="button"
                    onClick={markAllAsRead}
                    className="notification-mark-all"
                >
                    Đánh dấu tất cả đã đọc
                </button>
            </div>

            {/* LIST */}

            <div className="notification-list">
                {notifications.length === 0 ? (
                    <div className="notification-empty">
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
                                className={`notification-item ${notification.isRead ? "is-read" : "is-unread"}`}
                            >
                                <div className="notification-item-heading">
                                    <strong>
                                        {
                                            notification.title
                                        }
                                    </strong>

                                    <button
                                        type="button"
                                        onClick={(
                                            event
                                        ) => {
                                            event.stopPropagation();

                                            deleteNotification(
                                                notification.notificationId
                                            );
                                        }}
                                        className="notification-delete"
                                        aria-label="Xóa thông báo"
                                    >
                                        ×
                                    </button>
                                </div>

                                <div className="notification-message">
                                    {
                                        notification.message
                                    }
                                </div>

                                <div className="notification-time">
                                    {typeLabels[notification.type] || typeLabels.GENERAL}
                                    {notification.referenceId ? ` · #${notification.referenceId}` : ""}
                                </div>

                                <div className="notification-time">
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