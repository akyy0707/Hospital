import api from "./api";

const departmentService = {
    getAll: async () => {
        const response = await api.get("/Departments");
        return response.data;
    },

    getById: async (id) => {
        const response = await api.get(`/Departments/${id}`);
        return response.data;
    },

    create: async (data) => {
        const response = await api.post("/Departments", data);
        return response.data;
    },

    update: async (id, data) => {
        const response = await api.put(`/Departments/${id}`, data);
        return response.data;
    },

    delete: async (id) => {
        await api.delete(`/Departments/${id}`);
    },
};

export default departmentService;