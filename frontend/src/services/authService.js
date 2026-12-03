import api, { getApiErrorMessage } from "./api";

// Đăng nhập sai trả 401: không chuyển hướng về /login mà báo lỗi cho form.
async function post(path, body) {
  try {
    const response = await api.post(`/Auth${path}`, body, { skipAuthRedirect: true });
    return response.data;
  } catch (error) {
    throw new Error(getApiErrorMessage(error, "Có lỗi xảy ra."), { cause: error });
  }
}

export function registerUser(userData) {
  return post("/register", userData);
}

export function loginUser(loginData) {
  return post("/login", loginData);
}

export function forgotPassword(email) {
  return post("/forgot-password", { email });
}

export function resetPassword(resetData) {
  return post("/reset-password", {
    token: resetData.token,
    newPassword: resetData.newPassword,
  });
}
