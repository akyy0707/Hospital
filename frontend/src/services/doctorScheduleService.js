import api from "./api";

const doctorScheduleService = {
    getAll: async () => {
        const response = await api.get("/DoctorSchedules");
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

    delete: async (id) => {
        await api.delete(`/DoctorSchedules/${id}`);
    },
};

export default doctorScheduleService;