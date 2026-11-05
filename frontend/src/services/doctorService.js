import api from "./api";

const doctorService = {
    getAll: async () => {
        const response = await api.get("/Doctors");
        return response.data;
    },

    getById: async (id) => {
        const response = await api.get(`/Doctors/${id}`);
        return response.data;
    },

    getMine: async () => {
        const response = await api.get("/Doctors/me");
        return response.data;
    },

    updateMine: async (data) => {
        const response = await api.put("/Doctors/me", data);
        return response.data;
    },

    create: async (data) => {
        const response = await api.post("/Doctors", data);
        return response.data;
    },

    update: async (id, data) => {
        const response = await api.put(`/Doctors/${id}`, data);
        return response.data;
    },

    delete: async (id) => {
        await api.delete(`/Doctors/${id}`);
    },
};

export default doctorService;