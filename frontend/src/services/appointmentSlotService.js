import api from "./api";

const appointmentSlotService = {
    getAll: async () => {
        const response = await api.get("/AppointmentSlots");
        return response.data;
    },

    create: async (data) => {
        const response = await api.post("/AppointmentSlots", data);
        return response.data;
    },

    update: async (id, data) => {
        const response = await api.put(`/AppointmentSlots/${id}`, data);
        return response.data;
    },

    delete: async (id) => {
        await api.delete(`/AppointmentSlots/${id}`);
    },
};

export default appointmentSlotService;