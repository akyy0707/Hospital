import React, {
    createContext,
    useContext,
    useEffect,
    useState,
} from "react";

import {
    startSignalRConnection,
    stopSignalRConnection,
} from "../services/signalRService";

const NotificationContext = createContext(null);

const API_URL = "http://localhost:5139/api";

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

    const loadNotifications = async () => {
        const token = getToken();

        if (!token) {
            return;
        }

        try {
            const response = await fetch(
                `${API_URL}/Notification/me`,
                {
                    method: "GET",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json",
                    },
                }
            );

            if (!response.ok) {
                throw new Error(
                    `HTTP ${response.status}`
                );
            }

            const data = await response.json();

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
    };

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
    }, []);

    // =========================
    // MARK AS READ
    // =========================

    const markAsRead = async (notificationId) => {
        const token = getToken();

        if (!token) {
            return;
        }

        try {
            const response = await fetch(
                `${API_URL}/Notification/${notificationId}/read`,
                {
                    method: "PUT",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json",
                    },
                }
            );

            if (!response.ok) {
                throw new Error(
                    `HTTP ${response.status}`
                );
            }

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
            const response = await fetch(
                `${API_URL}/Notification/read-all`,
                {
                    method: "PUT",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json",
                    },
                }
            );

            if (!response.ok) {
                throw new Error(
                    `HTTP ${response.status}`
                );
            }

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

            const response = await fetch(
                `${API_URL}/Notification/${notificationId}`,
                {
                    method: "DELETE",
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            if (!response.ok) {
                throw new Error(
                    `HTTP ${response.status}`
                );
            }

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

export const useNotifications = () => {
    const context =
        useContext(NotificationContext);

    if (!context) {
        throw new Error(
            "useNotifications phải được sử dụng bên trong NotificationProvider"
        );
    }

    return context;
};