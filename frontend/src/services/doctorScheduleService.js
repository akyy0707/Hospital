import api from "./api";

const doctorScheduleService = {
    getAll: async () => {
        const response = await api.get("/DoctorSchedules");
        return response.data;
    },

    getPending: async () => {
        const response = await api.get("/DoctorSchedules/pending");
        return response.data;
    },

    getById: async (id) => {
        const response = await api.get(`/DoctorSchedules/${id}`);
        return response.data;
    },

    getByDoctorId: async (doctorId) => {
        const response = await api.get(
            `/DoctorSchedules/doctor/${doctorId}`
        );

        return response.data;
    },

    getMine: async () => {
        const response = await api.get("/DoctorSchedules/my");
        return response.data;
    },

    createMine: async (data) => {
        const response = await api.post("/DoctorSchedules/my", data);
        return response.data;
    },

    cancelMine: async (id) => {
        const response = await api.put(`/DoctorSchedules/my/${id}/cancel`);
        return response.data;
    },

    create: async (data) => {
        const response = await api.post("/DoctorSchedules", data);
        return response.data;
    },

    update: async (id, data) => {
        const response = await api.put(
            `/DoctorSchedules/${id}`,
            data
        );

        return response.data;
    },

    approve: async (id) => {
        const response = await api.put(`/DoctorSchedules/${id}/approve`);
        return response.data;
    },

    reject: async (id, reason) => {
        const response = await api.put(`/DoctorSchedules/${id}/reject`, { reason });
        return response.data;
    },

    cancel: async (id) => {
        const response = await api.put(`/DoctorSchedules/${id}/cancel`);
        return response.data;
    },

    delete: async (id) => {
        await api.delete(`/DoctorSchedules/${id}`);
    },
};

export default doctorScheduleService;