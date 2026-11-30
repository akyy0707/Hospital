import apiClient from "./api";

const notificationService = {
  create: async (request) => {
    const response = await apiClient.post("/Notification", request);
    return response.data;
  },
};

export default notificationService;
