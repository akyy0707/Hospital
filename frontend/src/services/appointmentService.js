import api from "./api";

const appointmentService = {
    getMyAppointments: async () => {
        const response = await api.get(
            "/Appointments/my"
        );

        return response.data;
    },

    getDoctorAppointments: async () => {
        const response = await api.get("/Appointments/doctor/my");
        return response.data;
    },

    getDoctorPatients: async () => {
        const response = await api.get("/Appointments/doctor/my/patients");
        return response.data;
    },

    getById: async (id) => {
        const response = await api.get(
            `/Appointments/${id}`
        );

        return response.data;
    },

    getAvailableSlots: async (doctorId, date) => {
        const response = await api.get(
            "/Appointments/available-slots",
            {
                params: {
                    doctorId,
                    date,
                },
            }
        );

        return response.data;
    },

    create: async (data) => {
        const response = await api.post(
            "/Appointments",
            data
        );

        return response.data;
    },

    cancel: async (id) => {
        const response = await api.put(
            `/Appointments/${id}/cancel`
        );

        return response.data;
    },
};

export default appointmentService;