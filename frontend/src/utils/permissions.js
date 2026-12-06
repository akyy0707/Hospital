// Quyền của người dùng hiện tại (đồng bộ với backend/Authorization/Permissions.cs).
// Backend là nơi kiểm tra quyền thật; frontend chỉ dùng để ẩn/hiện menu và chặn route.

export const PERMISSIONS = Object.freeze({
  USERS_MANAGE: "users.manage",
  ROLES_MANAGE: "roles.manage",
  CATALOG_MANAGE: "catalog.manage",
  SERVICES_VIEW: "services.view",
  SERVICES_MANAGE: "services.manage",
  SCHEDULES_MANAGE: "schedules.manage",
  CONTENT_MANAGE: "content.manage",
  NOTIFICATIONS_SEND: "notifications.send",
  STAFF_MANAGE: "staff.manage",
  PAYROLL_MANAGE: "payroll.manage",
  STAFF_SCHEDULES_ACCESS: "staff-schedules.access",
  STAFF_SCHEDULES_MANAGE: "staff-schedules.manage",
  DOCTOR_SCHEDULES_MANAGE: "doctor-schedules.manage",
  BILLING_VIEW: "billing.view",
  BILLING_COLLECT: "billing.collect",
  REPORTS_FINANCE: "reports.finance",
  EXPENSES_MANAGE: "expenses.manage",
  APPOINTMENTS_MANAGE: "appointments.manage",
  ENCOUNTERS_CHECKIN: "encounters.checkin",
  ENCOUNTERS_QUEUE: "encounters.queue",
  SERVICE_ORDERS_PROCESS: "service-orders.process",
  SERVICE_ORDERS_VIEW_ALL: "service-orders.view-all",
  SERVICE_ORDERS_RESULTS: "service-orders.results",
  SERVICE_ORDERS_CANCEL: "service-orders.cancel",
  DOCTOR_WORKSPACE: "doctor.workspace",
  CLINICAL_READ: "clinical.read",
  CLINICAL_READ_ALL: "clinical.read-all",
  CLINICAL_WRITE: "clinical.write",
  PRESCRIPTIONS_WRITE: "prescriptions.write",
  PHARMACY_DISPENSE: "pharmacy.dispense",
  PHARMACY_INVENTORY: "pharmacy.inventory",
  MEDICINES_MANAGE: "medicines.manage",
  PATIENT_PORTAL: "patient.portal",
});

const P = PERMISSIONS;

// Quyền ADMIN không có (thao tác lâm sàng của bác sĩ phụ trách, cổng bệnh nhân).
const ADMIN_EXCLUDED = [P.DOCTOR_WORKSPACE, P.CLINICAL_WRITE, P.PRESCRIPTIONS_WRITE, P.PATIENT_PORTAL];

/**
 * Quyền mặc định của role có sẵn. Chỉ dùng cho phiên đăng nhập cũ chưa lưu "permissions";
 * Header sẽ đồng bộ lại quyền thật từ /User/me ngay sau đó.
 */
export const DEFAULT_ROLE_PERMISSIONS = Object.freeze({
  ADMIN: Object.values(P).filter((key) => !ADMIN_EXCLUDED.includes(key)),
  DOCTOR: [P.SERVICES_VIEW, P.SERVICE_ORDERS_PROCESS, P.SERVICE_ORDERS_RESULTS, P.SERVICE_ORDERS_CANCEL, P.DOCTOR_WORKSPACE, P.STAFF_SCHEDULES_ACCESS,
    P.CLINICAL_READ, P.CLINICAL_WRITE, P.PRESCRIPTIONS_WRITE],
  PATIENT: [P.SERVICES_VIEW, P.CLINICAL_READ, P.PATIENT_PORTAL],
  PHARMACIST: [P.PHARMACY_DISPENSE, P.PHARMACY_INVENTORY, P.MEDICINES_MANAGE, P.STAFF_SCHEDULES_ACCESS],
  CASHIER: [P.BILLING_VIEW, P.BILLING_COLLECT, P.STAFF_SCHEDULES_ACCESS],
  RECEPTIONIST: [P.APPOINTMENTS_MANAGE, P.ENCOUNTERS_CHECKIN, P.ENCOUNTERS_QUEUE, P.STAFF_SCHEDULES_ACCESS],
  NURSE: [P.ENCOUNTERS_QUEUE, P.SERVICE_ORDERS_PROCESS, P.SERVICE_ORDERS_VIEW_ALL, P.STAFF_SCHEDULES_ACCESS],
  TECHNICIAN: [P.SERVICE_ORDERS_PROCESS, P.SERVICE_ORDERS_VIEW_ALL, P.SERVICE_ORDERS_RESULTS, P.STAFF_SCHEDULES_ACCESS],
  ACCOUNTANT: [P.SERVICES_VIEW, P.SERVICES_MANAGE, P.BILLING_VIEW, P.REPORTS_FINANCE, P.EXPENSES_MANAGE, P.STAFF_SCHEDULES_ACCESS],
  HR_MANAGER: [P.STAFF_MANAGE, P.PAYROLL_MANAGE, P.STAFF_SCHEDULES_ACCESS, P.STAFF_SCHEDULES_MANAGE, P.DOCTOR_SCHEDULES_MANAGE],
});

/**
 * Khu vực làm việc theo quyền, theo thứ tự ưu tiên khi chọn trang chủ sau đăng nhập.
 * Có một trong `permissions` là vào được.
 */
export const WORK_AREAS = Object.freeze([
  {
    path: "/admin", label: "Trang quản trị", icon: "bi-speedometer2",
    permissions: [P.USERS_MANAGE, P.ROLES_MANAGE, P.CATALOG_MANAGE, P.SCHEDULES_MANAGE, P.NOTIFICATIONS_SEND],
  },
  { path: "/doctor", label: "Khu vực bác sĩ", icon: "bi-clipboard2-pulse", permissions: [P.DOCTOR_WORKSPACE] },
  { path: "/hr", label: "Quản lý nhân sự", icon: "bi-people", permissions: [P.STAFF_MANAGE, P.PAYROLL_MANAGE, P.STAFF_SCHEDULES_MANAGE, P.DOCTOR_SCHEDULES_MANAGE] },
  {
    path: "/accounting", label: "Kế toán", icon: "bi-graph-up",
    permissions: [P.REPORTS_FINANCE, P.EXPENSES_MANAGE],
  },
  { path: "/cashier", label: "Khu vực thu ngân", icon: "bi-receipt", permissions: [P.BILLING_COLLECT] },
  { path: "/pharmacy", label: "Khu vực dược sĩ", icon: "bi-capsule", permissions: [P.PHARMACY_DISPENSE, P.PHARMACY_INVENTORY] },
  { path: "/reception", label: "Khu vực lễ tân", icon: "bi-person-badge", permissions: [P.APPOINTMENTS_MANAGE, P.ENCOUNTERS_CHECKIN] },
  { path: "/nurse", label: "Khu vực điều dưỡng", icon: "bi-heart-pulse", permissions: [P.ENCOUNTERS_QUEUE] },
  { path: "/technician", label: "Khu vực kỹ thuật viên", icon: "bi-clipboard2-data", permissions: [P.SERVICE_ORDERS_RESULTS] },
  { path: "/staff-schedules", label: "Lịch trực của tôi", icon: "bi-calendar2-week", permissions: [P.STAFF_SCHEDULES_ACCESS, P.STAFF_SCHEDULES_MANAGE] },
]);

export function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    return null;
  }
}

export function getRole(user = getStoredUser()) {
  return String(user?.role || user?.Role || "").toUpperCase();
}

/** Danh sách quyền của người dùng; phiên cũ không có "permissions" thì dùng quyền mặc định của role. */
export function getPermissions(user = getStoredUser()) {
  if (!user) return [];
  const list = user.permissions || user.Permissions;
  if (Array.isArray(list)) return list;
  return DEFAULT_ROLE_PERMISSIONS[getRole(user)] || [];
}

export function hasPermission(permission, user = getStoredUser()) {
  return getPermissions(user).includes(permission);
}

export function hasAnyPermission(permissions, user = getStoredUser()) {
  const owned = getPermissions(user);
  return permissions.some((permission) => owned.includes(permission));
}

/** Các khu vực làm việc người dùng vào được. */
export function getWorkAreas(user = getStoredUser()) {
  return WORK_AREAS.filter((area) => hasAnyPermission(area.permissions, user));
}

/** Trang mở sau khi đăng nhập: khu vực đầu tiên có quyền, không có thì null (bệnh nhân / khách). */
export function getHomePath(user = getStoredUser()) {
  return getWorkAreas(user)[0]?.path || null;
}
