import api, { getApiErrorMessage } from "./api";

// Trang tin tức công khai: token hết hạn không được đẩy người đọc về /login.
async function request(path, options = {}) {
    try {
        const response = await api.request({
            url: path,
            method: options.method || "GET",
            data: options.body,
            skipAuthRedirect: true,
        });
        return response.data || null;
    } catch (error) {
        throw new Error(getApiErrorMessage(error, "Không thể hoàn tất yêu cầu."), { cause: error });
    }
}

function jsonRequest(method, body) {
    return { method, body };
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
