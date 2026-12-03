import { useCallback, useEffect, useMemo, useState } from "react";
import AppSelect from "../../components/AppSelect";
import roleService, { groupPermissions, isValidRoleName, normalizeRoleName } from "../../services/roleService";
import { getApiErrorMessage } from "../../services/api";
import "./roles-page.css";

const NEW_ROLE = "new";
const emptyDraft = { roleName: "", description: "", hrManageable: false, permissions: [] };

function toDraft(role) {
  return {
    roleName: role.roleName,
    description: role.description || "",
    hrManageable: role.hrManageable,
    permissions: [...role.permissions],
  };
}

/** Admin tạo vai trò và tick quyền cho từng vai trò. */
export default function RolesPage() {
  const [catalog, setCatalog] = useState([]);
  const [roles, setRoles] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [draft, setDraft] = useState(emptyDraft);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);

  const load = useCallback(async (keepId) => {
    const [catalogData, roleData] = await Promise.all([
      roleService.getPermissionCatalog(),
      roleService.getRoles(),
    ]);
    setCatalog(catalogData || []);
    setRoles(roleData || []);
    const next = (roleData || []).find((role) => role.roleId === keepId) || (roleData || [])[0];
    if (next) {
      setSelectedId(next.roleId);
      setDraft(toDraft(next));
    }
  }, []);

  useEffect(() => {
    const run = async () => {
      try {
        await load();
      } catch (error) {
        setNotice({ type: "danger", message: getApiErrorMessage(error, "Không tải được danh sách vai trò.") });
      } finally {
        setLoading(false);
      }
    };
    run();
  }, [load]);

  const groups = useMemo(() => groupPermissions(catalog), [catalog]);
  const isNew = selectedId === NEW_ROLE;
  const selected = roles.find((role) => role.roleId === selectedId) || null;
  const readOnly = !isNew && selected && !selected.editable;
  const privilegedKeys = useMemo(() => catalog.filter((p) => p.privileged).map((p) => p.key), [catalog]);
  const hasPrivileged = draft.permissions.some((key) => privilegedKeys.includes(key));

  const selectRole = (role) => {
    setNotice(null);
    setSelectedId(role.roleId);
    setDraft(toDraft(role));
  };

  const startNew = () => {
    setNotice(null);
    setSelectedId(NEW_ROLE);
    setDraft(emptyDraft);
  };

  const togglePermission = (key) => {
    setDraft((current) => ({
      ...current,
      permissions: current.permissions.includes(key)
        ? current.permissions.filter((item) => item !== key)
        : [...current.permissions, key],
    }));
  };

  const toggleGroup = (group, checked) => {
    const keys = group.permissions.map((p) => p.key);
    setDraft((current) => ({
      ...current,
      permissions: checked
        ? [...new Set([...current.permissions, ...keys])]
        : current.permissions.filter((key) => !keys.includes(key)),
    }));
  };

  const copyFrom = (roleId) => {
    const source = roles.find((role) => String(role.roleId) === String(roleId));
    if (source) setDraft((current) => ({ ...current, permissions: [...source.permissions] }));
  };

  const save = async (event) => {
    event.preventDefault();
    const roleName = normalizeRoleName(draft.roleName);
    if (isNew && !isValidRoleName(roleName)) {
      setNotice({ type: "danger", message: "Mã vai trò gồm 3-50 ký tự A-Z, 0-9, dấu gạch dưới (ví dụ HEAD_NURSE)." });
      return;
    }
    setSaving(true);
    setNotice(null);
    try {
      const body = { ...draft, roleName };
      const saved = isNew
        ? await roleService.createRole(body)
        : await roleService.updateRole(selectedId, body);
      await load(saved.roleId);
      setNotice({ type: "success", message: isNew ? `Đã tạo vai trò ${saved.roleName}.` : "Đã lưu phân quyền. Có hiệu lực ngay với người dùng thuộc vai trò này." });
    } catch (error) {
      setNotice({ type: "danger", message: getApiErrorMessage(error, "Không lưu được vai trò.") });
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!selected || !window.confirm(`Xóa vai trò ${selected.roleName}?`)) return;
    setSaving(true);
    try {
      await roleService.deleteRole(selected.roleId);
      await load();
      setNotice({ type: "success", message: "Đã xóa vai trò." });
    } catch (error) {
      setNotice({ type: "danger", message: getApiErrorMessage(error, "Không xóa được vai trò.") });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="text-center py-5"><div className="spinner-border text-primary" role="status" /></div>;
  }

  return (
    <div className="roles-page">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h1 className="h4 fw-bold mb-1">Vai trò và phân quyền</h1>
          <p className="text-secondary mb-0">Tạo vai trò mới và chọn từng quyền. Thay đổi có hiệu lực ngay ở lần gọi API kế tiếp.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={startNew}>Tạo vai trò</button>
      </div>

      {notice && <div className={`alert alert-${notice.type}`} role="alert">{notice.message}</div>}

      <div className="roles-page__layout">
        <nav className="roles-page__list" aria-label="Danh sách vai trò">
          {roles.map((role) => (
            <button
              key={role.roleId}
              type="button"
              className={`roles-page__item ${selectedId === role.roleId ? "is-active" : ""}`}
              onClick={() => selectRole(role)}
            >
              <span className="roles-page__item-name">{role.description || role.roleName}</span>
              <span className="roles-page__item-meta">
                {role.roleName} · {role.userCount} người · {role.permissions.length} quyền
              </span>
              <span className="roles-page__badges">
                {role.isSystem ? <span className="badge text-bg-light">Hệ thống</span> : <span className="badge text-bg-info">Tự tạo</span>}
                {role.hrManageable && <span className="badge text-bg-success">Nhân sự quản lý</span>}
              </span>
            </button>
          ))}
          {isNew && (
            <div className="roles-page__item is-active"><span className="roles-page__item-name">Vai trò mới</span></div>
          )}
        </nav>

        <form className="roles-page__editor card border-0 shadow-sm" onSubmit={save}>
          <div className="card-body">
            <div className="row g-3 mb-3">
              <div className="col-md-4">
                <label className="form-label" htmlFor="role-name">Mã vai trò</label>
                <input
                  id="role-name"
                  className="form-control"
                  value={draft.roleName}
                  disabled={!isNew && selected?.isSystem}
                  readOnly={readOnly}
                  placeholder="VD: HEAD_NURSE"
                  onChange={(e) => setDraft({ ...draft, roleName: normalizeRoleName(e.target.value, { typing: true }) })}
                />
              </div>
              <div className="col-md-5">
                <label className="form-label" htmlFor="role-description">Tên hiển thị</label>
                <input
                  id="role-description"
                  className="form-control"
                  value={draft.description}
                  readOnly={readOnly}
                  maxLength={255}
                  placeholder="VD: Điều dưỡng trưởng"
                  onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                />
              </div>
              {isNew && (
                <div className="col-md-3">
                  <label className="form-label" htmlFor="role-copy">Sao chép quyền từ</label>
                  <AppSelect id="role-copy" value="" onChange={(e) => copyFrom(e.target.value)}>
                    <option value="">-- Không --</option>
                    {roles.map((role) => (
                      <option key={role.roleId} value={role.roleId}>{role.description || role.roleName}</option>
                    ))}
                  </AppSelect>
                </div>
              )}
            </div>

            <div className="form-check mb-3">
              <input
                id="role-hr"
                type="checkbox"
                className="form-check-input"
                checked={draft.hrManageable}
                disabled={readOnly || (!isNew && selected?.isSystem)}
                onChange={(e) => setDraft({ ...draft, hrManageable: e.target.checked })}
              />
              <label className="form-check-label" htmlFor="role-hr">
                Phòng nhân sự được tạo tài khoản và gán vai trò này
              </label>
              {draft.hrManageable && hasPrivileged && (
                <div className="form-text text-danger">
                  Vai trò do nhân sự quản lý không được có quyền quản lý người dùng hoặc phân quyền.
                </div>
              )}
            </div>

            {readOnly && (
              <div className="alert alert-secondary py-2">
                ADMIN có toàn quyền quản trị (trừ ghi bệnh án, kê đơn thay bác sĩ và cổng bệnh nhân) và không chỉnh sửa được.
              </div>
            )}

            <div className="roles-page__groups">
              {groups.map((group) => {
                const keys = group.permissions.map((p) => p.key);
                const checkedCount = keys.filter((key) => draft.permissions.includes(key)).length;
                return (
                  <fieldset key={group.name} className="roles-page__group">
                    <legend>
                      <label className="d-flex align-items-center gap-2 mb-0">
                        <input
                          type="checkbox"
                          className="form-check-input mt-0"
                          aria-label={`Chọn tất cả nhóm ${group.name}`}
                          checked={checkedCount === keys.length}
                          ref={(el) => { if (el) el.indeterminate = checkedCount > 0 && checkedCount < keys.length; }}
                          disabled={readOnly}
                          onChange={(e) => toggleGroup(group, e.target.checked)}
                        />
                        {group.name}
                        <span className="text-secondary small">({checkedCount}/{keys.length})</span>
                      </label>
                    </legend>
                    {group.permissions.map((permission) => (
                      <label key={permission.key} className="roles-page__permission">
                        <input
                          type="checkbox"
                          className="form-check-input"
                          checked={draft.permissions.includes(permission.key)}
                          disabled={readOnly}
                          onChange={() => togglePermission(permission.key)}
                        />
                        <span>
                          <strong>{permission.name}</strong>
                          <small className="d-block text-secondary">{permission.description}</small>
                          <code className="small">{permission.key}</code>
                        </span>
                      </label>
                    ))}
                  </fieldset>
                );
              })}
            </div>
          </div>
          {!readOnly && (
            <div className="card-footer bg-white d-flex justify-content-between gap-2">
              <span>
                {!isNew && selected && !selected.isSystem && (
                  <button type="button" className="btn btn-outline-danger" onClick={remove} disabled={saving || selected.userCount > 0}
                    title={selected.userCount > 0 ? "Vai trò đang có người dùng" : undefined}>
                    Xóa vai trò
                  </button>
                )}
              </span>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? "Đang lưu..." : isNew ? "Tạo vai trò" : "Lưu phân quyền"}
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
