import api from "./api";

const patientService = {

    // ================================
    // GET MY PROFILE
    // ================================

    getMyEncounters: async () => {
        const response = await api.get("/Patients/me/encounters");
        return response.data;
    },

    getMyEncounter: async (encounterId) => {
        const response = await api.get(`/Patients/me/encounters/${encounterId}`);
        return response.data;
    },

    getMyProfile: async () => {
        const response = await api.get(
            "/Patients/me"
        );

        return response.data;
    },


    // ================================
    // UPDATE MY PROFILE
    // ================================

    updateMyProfile: async (data) => {
        const response = await api.put(
            "/Patients/me",
            data
        );

        return response.data;
    },


    // ================================
    // UPLOAD AVATAR
    // ================================

    uploadAvatar: async (file) => {

        const formData = new FormData();

        formData.append(
            "file",
            file
        );

        const response = await api.post(
            "/Patients/me/avatar",
            formData,
            {
                headers: {
                    "Content-Type": "multipart/form-data",
                },
            }
        );

        return response.data;
    },


    // ================================
    // MEDICAL HISTORY
    // ================================

    getMedicalHistory: async () => {

        const response = await api.get(
            "/Patients/me/medical-history"
        );

        return response.data;
    },
};

export default patientService;