import apiClient from "./api";

const adminService = {
  getDashboardStats: async () => {
    const response = await apiClient.get("/User/dashboard/stats");
    return response.data;
  },

  getUsers: async () => {
    const response = await apiClient.get("/User");
    return response.data;
  },

  getUserById: async (userId) => {
    const response = await apiClient.get(`/User/${userId}`);
    return response.data;
  },

  createUser: async (userData) => {
    const response = await apiClient.post("/User", userData);
    return response.data;
  },

  updateUser: async (userId, userData) => {
    const response = await apiClient.put(`/User/${userId}`, userData);
    return response.data;
  },

  // Khóa / mở khóa tài khoản
  setUserStatus: async (userId, isActive) => {
    const response = await apiClient.put(`/User/${userId}/status`, {
      isActive,
    });
    return response.data;
  },

  lockUser: async (userId) => {
    return await adminService.setUserStatus(userId, false);
  },

  unlockUser: async (userId) => {
    return await adminService.setUserStatus(userId, true);
  },

  getRoles: async () => {
    const response = await apiClient.get("/User/roles");
    return response.data;
  },

  getUserRoles: async (userId) => {
    const response = await apiClient.get(`/User/${userId}/roles`);
    return response.data;
  },

  changeRole: async (userId, role) => {
    const response = await apiClient.put(`/User/${userId}/role`, { role });
    return response.data;
  },
};

export default adminService;
