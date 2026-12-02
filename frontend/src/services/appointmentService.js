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

    getAutoAvailableSlots: async (departmentId, date, serviceId) => {
        const response = await api.get(
            "/Appointments/auto-available-slots",
            { params: { departmentId, date, serviceId } }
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

    createAuto: async (data) => {
        const response = await api.post("/Appointments/auto", data);
        return response.data;
    },

    cancel: async (id) => {
        const response = await api.put(
            `/Appointments/${id}/cancel`
        );

        return response.data;
    },

    getAll: async (params) => {
        const response = await api.get("/Appointments/all", { params });
        return response.data;
    },
    checkInAtDesk: async (appointmentId) => {
        const response = await api.post(`/encounters/appointments/${appointmentId}/check-in`);
        return response.data;
    },
    getEncounterQueue: async () => {
        const response = await api.get("/encounters/queue");
        return response.data;
    },
    confirm: async (id) => {
        const response = await api.put(`/Appointments/${id}/confirm`);
        return response.data;
    },
    closeEncounter: async (encounterId) => {
        const response = await api.post(`/encounters/${encounterId}/close`);
        return response.data;
    },
    issueQr: async (appointmentId) => {
        const response = await api.post(
            `/encounters/appointments/${appointmentId}/qr`
        );
        return response.data;
    },

    resolveQr: async (token) => {
        const response = await api.post(
            "/encounters/qr/resolve",
            { token }
        );
        return response.data;
    },

    getEncounter: async (encounterId) => {
        const response = await api.get(`/encounters/${encounterId}`);
        return response.data;
    },

    getMyOpenEncounters: async () => {
        const response = await api.get("/encounters/my");
        return response.data;
    },

    referEncounter: async (encounterId, referral) => {
        const response = await api.post(
            `/encounters/${encounterId}/referrals`,
            referral
        );
        return response.data;
    },
};

export default appointmentService;