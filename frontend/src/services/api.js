import axios from "axios";
import { API_URL } from "../config";

const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error),
);

api.interceptors.response.use(
  (response) => response,

  (error) => {
    if (error.response?.status === 401 && !error.config?.skipAuthRedirect) {
      console.warn("Unauthorized");

      // Có thể chuyển về login nếu muốn
      window.location.href = "/login";
    }

    return Promise.reject(error);
  },
);

// Lấy thông báo lỗi từ response của backend (chuỗi, { message } hoặc ProblemDetails).
export function getApiErrorMessage(error, fallback = "Có lỗi xảy ra.") {
  const data = error?.response?.data;

  if (typeof data === "string" && data) {
    return data;
  }

  return data?.message || data?.title || (error?.response ? fallback : error?.message) || fallback;
}

export default api;
