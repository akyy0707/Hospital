import api from "./api";

/** Vai trò và phân quyền (admin). */
const roleService = {
  getPermissionCatalog: async () => (await api.get("/roles/permissions")).data,
  getRoles: async () => (await api.get("/roles")).data,
  createRole: async (data) => (await api.post("/roles", data)).data,
  updateRole: async (roleId, data) => (await api.put(`/roles/${roleId}`, data)).data,
  deleteRole: async (roleId) => (await api.delete(`/roles/${roleId}`)).data,
};

/** Gom danh mục quyền theo nhóm, giữ thứ tự xuất hiện. */
export function groupPermissions(catalog) {
  const groups = [];
  const byName = new Map();
  for (const permission of catalog || []) {
    if (!byName.has(permission.group)) {
      const group = { name: permission.group, permissions: [] };
      byName.set(permission.group, group);
      groups.push(group);
    }
    byName.get(permission.group).permissions.push(permission);
  }
  return groups;
}

/**
 * Chuẩn hóa mã vai trò người dùng nhập: bỏ dấu, chữ hoa, khoảng trắng/gạch ngang thành gạch dưới.
 * `typing`: đang gõ thì giữ gạch dưới cuối để gõ tiếp được từ sau ("head " → "HEAD_").
 */
export function normalizeRoleName(value, { typing = false } = {}) {
  const name = String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "D")
    .toUpperCase()
    .replace(/[\s-]+/g, "_")
    .replace(/[^A-Z0-9_]/g, "")
    .replace(/_+/g, "_")
    .replace(/^_+/, "");
  return typing ? name : name.replace(/_+$/, "");
}

export function isValidRoleName(value) {
  return /^[A-Z][A-Z0-9_]{2,49}$/.test(value || "") && value !== "ADMIN";
}

export default roleService;
