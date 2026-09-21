const API_URL =
    import.meta.env.VITE_API_URL || "http://localhost:5139/api";

const getToken = () => {
    return localStorage.getItem("token");
};

const request = async (url, options = {}) => {
    const token = getToken();

    const response = await fetch(`${API_URL}${url}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...(token && {
                Authorization: `Bearer ${token}`,
            }),
            ...(options.headers || {}),
        },
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
        throw new Error(
            data?.message ||
            data?.title ||
            "Có lỗi xảy ra."
        );
    }

    return data;
};

const patientService = {
    getMyProfile() {
        return request("/Patients/me");
    },

    updateMyProfile(data) {
        return request("/Patients/me", {
            method: "PUT",
            body: JSON.stringify(data),
        });
    },

    getMedicalHistory() {
        return request("/Patients/me/medical-history");
    },
};

export default patientService;