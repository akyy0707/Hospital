// Cấu hình địa chỉ backend dùng chung cho toàn bộ frontend.
// VITE_API_URL có thể là URL tuyệt đối (dev: http://localhost:5139/api)
// hoặc đường dẫn tương đối "/api" khi frontend và backend chạy chung domain (Docker + nginx).
export const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:5139/api").replace(/\/+$/, "");

// Gốc backend (bỏ hậu tố /api): dùng cho ảnh upload và SignalR hub. Rỗng khi API_URL là "/api".
export const API_ORIGIN = API_URL.replace(/\/api$/, "");

export const NOTIFICATION_HUB_URL = `${API_ORIGIN}/hubs/notification`;
