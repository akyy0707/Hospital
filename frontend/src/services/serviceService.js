import api from "./api";

const serviceService = {
    getAll: async () => {
        const response = await api.get("/Services");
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
};

export default serviceService;