import api from "./api";

const staffScheduleService = {
    getMine: async () => (await api.get("/staff-schedules/my")).data,
    register: async (data) => (await api.post("/staff-schedules/my", data)).data,
    cancelMine: async (id) => (await api.put(`/staff-schedules/my/${id}/cancel`)).data,
    getAll: async () => (await api.get("/staff-schedules")).data,
    getAssignees: async () => (await api.get("/staff-schedules/assignees")).data,
    assign: async (data) => (await api.post("/staff-schedules", data)).data,
    update: async (id, data) => (await api.put(`/staff-schedules/${id}`, data)).data,
    approve: async (id, data) => (await api.put(`/staff-schedules/${id}/approve`, data)).data,
    reject: async (id, reason) => (await api.put(`/staff-schedules/${id}/reject`, { reason })).data,
    delete: async (id) => api.delete(`/staff-schedules/${id}`),
};

export default staffScheduleService;
