import {
    useCallback,
    useEffect,
    useState,
} from "react";
import { NotificationContext } from "./notification-context";

import {
    startSignalRConnection,
    stopSignalRConnection,
} from "../services/signalRService";

import api from "../services/api";

// Lỗi tải thông báo chỉ ghi log, không đẩy người dùng về /login.
const silent = { skipAuthRedirect: true };

export const NotificationProvider = ({ children }) => {
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [connected, setConnected] = useState(false);

    const getToken = () => {
        return localStorage.getItem("token");
    };

    // =========================
    // LOAD NOTIFICATIONS
    // =========================

    const loadNotifications = useCallback(async () => {
        const token = getToken();

        if (!token) {
            return;
        }

        try {
            const { data } = await api.get("/Notification/me", silent);

            setNotifications(data);

            setUnreadCount(
                data.filter(
                    (notification) =>
                        !notification.isRead
                ).length
            );
        } catch (error) {
            console.error(
                "Không thể lấy notification:",
                error
            );
        }
    }, []);

    // =========================
    // SIGNALR
    // =========================

    useEffect(() => {
        let mounted = true;
        let syncId = 0;

        const synchronizeAuth = async () => {
            const currentSyncId = ++syncId;
            const token = getToken();
            setConnected(false);

            await stopSignalRConnection();

            if (!mounted || currentSyncId !== syncId) {
                return;
            }

            if (!token) {
                setNotifications([]);
                setUnreadCount(0);
                return;
            }

            await loadNotifications();
            if (!mounted || currentSyncId !== syncId) {
                return;
            }

            const connection = await startSignalRConnection(
                token,
                (newNotification) => {
                    if (!mounted || currentSyncId !== syncId) {
                        return;
                    }

                    setNotifications((previous) => [newNotification, ...previous]);
                    setUnreadCount((previous) => previous + 1);
                }
            );

            if (connection && mounted && currentSyncId === syncId) {
                setConnected(true);
            }
        };

        synchronizeAuth();
        window.addEventListener("auth-changed", synchronizeAuth);

        return () => {
            mounted = false;
            window.removeEventListener("auth-changed", synchronizeAuth);
            setConnected(false);
            stopSignalRConnection();
        };
    }, [loadNotifications]);

    // =========================
    // MARK AS READ
    // =========================

    const markAsRead = async (notificationId) => {
        const token = getToken();

        if (!token) {
            return;
        }

        const notification = notifications.find(
            (item) => item.notificationId === notificationId
        );
        if (!notification || notification.isRead) {
            return;
        }

        try {
            await api.put(`/Notification/${notificationId}/read`, null, silent);

            setNotifications((previous) =>
                previous.map((notification) =>
                    notification.notificationId ===
                        notificationId
                        ? {
                            ...notification,
                            isRead: true,
                        }
                        : notification
                )
            );

            setUnreadCount((previous) =>
                Math.max(previous - 1, 0)
            );
        } catch (error) {
            console.error(
                "Không thể đánh dấu notification:",
                error
            );
        }
    };

    // =========================
    // MARK ALL AS READ
    // =========================

    const markAllAsRead = async () => {
        const token = getToken();

        if (!token) {
            return;
        }

        try {
            await api.put("/Notification/read-all", null, silent);

            setNotifications((previous) =>
                previous.map((notification) => ({
                    ...notification,
                    isRead: true,
                }))
            );

            setUnreadCount(0);
        } catch (error) {
            console.error(
                "Không thể đánh dấu tất cả notification:",
                error
            );
        }
    };

    // =========================
    // DELETE
    // =========================

    const deleteNotification = async (
        notificationId
    ) => {
        const token = getToken();

        if (!token) {
            return;
        }

        try {
            const notification =
                notifications.find(
                    (item) =>
                        item.notificationId ===
                        notificationId
                );

            await api.delete(`/Notification/${notificationId}`, silent);

            setNotifications((previous) =>
                previous.filter(
                    (item) =>
                        item.notificationId !==
                        notificationId
                )
            );

            if (
                notification &&
                !notification.isRead
            ) {
                setUnreadCount((previous) =>
                    Math.max(previous - 1, 0)
                );
            }
        } catch (error) {
            console.error(
                "Không thể xóa notification:",
                error
            );
        }
    };

    return (
        <NotificationContext.Provider
            value={{
                notifications,
                unreadCount,
                connected,
                loadNotifications,
                markAsRead,
                markAllAsRead,
                deleteNotification,
            }}
        >
            {children}
        </NotificationContext.Provider>
    );
};