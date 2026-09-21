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

const appointmentService = {
    getMyAppointments() {
        return request("/Appointments/my");
    },

    getById(id) {
        return request(`/Appointments/${id}`);
    },

    getAvailableSlots(doctorId, date) {
        const params = new URLSearchParams({
            doctorId: String(doctorId),
            date,
        });

        return request(
            `/Appointments/available-slots?${params}`
        );
    },

    create(data) {
        return request("/Appointments", {
            method: "POST",
            body: JSON.stringify(data),
        });
    },

    cancel(id) {
        return request(`/Appointments/${id}/cancel`, {
            method: "PUT",
        });
    },
};

export default appointmentService;