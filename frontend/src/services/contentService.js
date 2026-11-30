const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5139/api";

async function request(path, options = {}) {
    const token = localStorage.getItem("token");
    const response = await fetch(`${API_URL}${path}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...options.headers,
        },
    });

    const contentType = response.headers.get("content-type") || "";
    const data = contentType.includes("application/json")
        ? await response.json()
        : await response.text();

    if (!response.ok) {
        throw new Error(
            typeof data === "string"
                ? data
                : data?.message || data?.title || "Không thể hoàn tất yêu cầu.",
        );
    }

    return data || null;
}

function jsonRequest(method, body) {
    return { method, body: JSON.stringify(body) };
}

const contentService = {
    getNews(includeDrafts = false) {
        return request(includeDrafts ? "/News" : "/News/published");
    },
    getNewsById(id) {
        return request(`/News/${id}`);
    },
    saveNews(id, data) {
        return request(id ? `/News/${id}` : "/News", jsonRequest(id ? "PUT" : "POST", data));
    },
    deleteNews(id) {
        return request(`/News/${id}`, { method: "DELETE" });
    },
    getHealthArticles(includeDrafts = false) {
        return request(includeDrafts ? "/HealthArticles" : "/HealthArticles/published");
    },
    getHealthArticleById(id) {
        return request(`/HealthArticles/${id}`);
    },
    saveHealthArticle(id, data) {
        return request(
            id ? `/HealthArticles/${id}` : "/HealthArticles",
            jsonRequest(id ? "PUT" : "POST", data),
        );
    },
    deleteHealthArticle(id) {
        return request(`/HealthArticles/${id}`, { method: "DELETE" });
    },
};

export default contentService;
