import api from "./api";

const serviceService = {
    getAll: async () => {
        const response = await api.get("/Services");
        return response.data;
    },

    getAllForManagement: async () => {
        const response = await api.get("/Services/manage");
        return response.data;
    },

    getByDepartment: async (departmentId) => {
        const response = await api.get(
            `/Services/department/${departmentId}`
        );

        return response.data;
    },

    getById: async (id) => {
        const response = await api.get(
            `/Services/${id}`
        );

        return response.data;
    },

    create: async (data) => {
        const response = await api.post("/Services", data);
        return response.data;
    },

    update: async (id, data) => {
        const response = await api.put(`/Services/${id}`, data);
        return response.data;
    },

    delete: async (id) => {
        await api.delete(`/Services/${id}`);
    },
};

export default serviceService;