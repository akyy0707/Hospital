import { API_ORIGIN } from "../config";

/** Chuyển đường dẫn avatar (vd: /uploads/avatars/x.jpg) thành URL đầy đủ tới backend. */
export function resolveAvatarUrl(avatarUrl) {
    if (!avatarUrl) return "";
    if (/^(https?:|blob:|data:)/i.test(avatarUrl)) return avatarUrl;
    return `${API_ORIGIN}${avatarUrl.startsWith("/") ? "" : "/"}${avatarUrl}`;
}

/** Cập nhật user trong localStorage và báo cho Header vẽ lại. */
export function updateStoredUser(patch) {
    let user;
    try {
        user = JSON.parse(localStorage.getItem("user") || "null");
    } catch {
        user = null;
    }
    if (!user) return;

    const defined = Object.fromEntries(
        Object.entries(patch).filter(([, value]) => value !== undefined),
    );
    const next = { ...user, ...defined };
    if (JSON.stringify(next) === JSON.stringify(user)) return;

    localStorage.setItem("user", JSON.stringify(next));
    window.dispatchEvent(new Event("auth-changed"));
}