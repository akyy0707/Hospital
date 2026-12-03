import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  DEFAULT_ROLE_PERMISSIONS,
  PERMISSIONS,
  WORK_AREAS,
  getHomePath,
  getPermissions,
  getRole,
  getStoredUser,
  getWorkAreas,
  hasAnyPermission,
  hasPermission,
} from "./permissions";

const P = PERMISSIONS;

describe("getPermissions", () => {
  it("dùng danh sách quyền đã lưu khi đăng nhập", () => {
    expect(getPermissions({ role: "DOCTOR", permissions: [P.BILLING_VIEW] })).toEqual([P.BILLING_VIEW]);
  });

  it("phiên cũ chưa có permissions thì lấy quyền mặc định của role", () => {
    expect(getPermissions({ role: "cashier" })).toEqual(DEFAULT_ROLE_PERMISSIONS.CASHIER);
  });

  it("không đăng nhập thì không có quyền", () => {
    expect(getPermissions(null)).toEqual([]);
  });

  it("role tự tạo không có permissions lưu sẵn thì không có quyền", () => {
    expect(getPermissions({ role: "HEAD_NURSE" })).toEqual([]);
  });

  it("đọc user từ localStorage khi không truyền tham số", () => {
    localStorage.setItem("user", JSON.stringify({ role: "PATIENT", permissions: [P.PATIENT_PORTAL] }));
    expect(getPermissions()).toEqual([P.PATIENT_PORTAL]);
  });

  it("localStorage hỏng không làm lỗi trang", () => {
    localStorage.setItem("user", "{not json");
    expect(getStoredUser()).toBeNull();
    expect(getPermissions()).toEqual([]);
  });
});

describe("hasPermission / hasAnyPermission", () => {
  const user = { role: "X", permissions: [P.PAYROLL_MANAGE, P.REPORTS_FINANCE] };

  it("có quyền", () => expect(hasPermission(P.PAYROLL_MANAGE, user)).toBe(true));
  it("không có quyền", () => expect(hasPermission(P.USERS_MANAGE, user)).toBe(false));
  it("có một trong các quyền", () => expect(hasAnyPermission([P.USERS_MANAGE, P.REPORTS_FINANCE], user)).toBe(true));
  it("không có quyền nào", () => expect(hasAnyPermission([P.USERS_MANAGE, P.ROLES_MANAGE], user)).toBe(false));
});

describe("getRole", () => {
  it("chuẩn hóa chữ hoa và chấp nhận khóa Role", () => {
    expect(getRole({ role: "nurse" })).toBe("NURSE");
    expect(getRole({ Role: "Doctor" })).toBe("DOCTOR");
    expect(getRole(null)).toBe("");
  });
});

describe("getHomePath", () => {
  it.each([
    ["ADMIN", "/admin"],
    ["DOCTOR", "/doctor"],
    ["HR_MANAGER", "/hr"],
    ["ACCOUNTANT", "/accounting"],
    ["CASHIER", "/cashier"],
    ["PHARMACIST", "/pharmacy"],
    ["RECEPTIONIST", "/reception"],
    ["NURSE", "/nurse"],
    ["TECHNICIAN", "/technician"],
    ["PATIENT", null],
  ])("role %s mở %s sau đăng nhập", (role, expected) => {
    expect(getHomePath({ role })).toBe(expected);
  });

  it("role tự tạo chỉ có quyền tính lương thì vào trang nhân sự", () => {
    expect(getHomePath({ role: "PAYROLL_CLERK", permissions: [P.PAYROLL_MANAGE] })).toBe("/hr");
  });

  it("admin thấy cả khu nhân sự và kế toán", () => {
    const paths = getWorkAreas({ role: "ADMIN" }).map((area) => area.path);
    expect(paths).toEqual(expect.arrayContaining(["/admin", "/hr", "/accounting", "/cashier", "/pharmacy"]));
    expect(paths).not.toContain("/doctor");
  });
});

describe("quyền mặc định", () => {
  it("admin không ghi bệnh án, kê đơn hay dùng cổng bệnh nhân", () => {
    const admin = DEFAULT_ROLE_PERMISSIONS.ADMIN;
    [P.DOCTOR_WORKSPACE, P.CLINICAL_WRITE, P.PRESCRIPTIONS_WRITE, P.PATIENT_PORTAL]
      .forEach((key) => expect(admin).not.toContain(key));
    expect(admin).toEqual(expect.arrayContaining([P.ROLES_MANAGE, P.PAYROLL_MANAGE, P.CONTENT_MANAGE]));
  });

  it("mọi khu vực làm việc chỉ dùng quyền có trong danh mục", () => {
    const keys = Object.values(P);
    WORK_AREAS.forEach((area) => area.permissions.forEach((key) => expect(keys).toContain(key)));
  });
});

// Frontend nhân bản danh mục quyền của backend: đọc thẳng Permissions.cs để hai bên không lệch nhau.
describe("đồng bộ với backend/Authorization/Permissions.cs", () => {
  const source = readFileSync(
    // vitest chạy trong thư mục frontend.
    resolve(process.cwd(), "../backend/Authorization/Permissions.cs"),
    "utf8",
  );
  const constants = Object.fromEntries(
    [...source.matchAll(/public const string (\w+) = "([^"]+)";/g)].map((m) => [m[1], m[2]]),
  );

  it("cùng tập khóa quyền", () => {
    const backendKeys = Object.entries(constants)
      .filter(([name]) => name !== "ClaimType" && name !== "AdminRole")
      .map(([, key]) => key)
      .sort();
    expect(Object.values(P).sort()).toEqual(backendKeys);
  });

  it("cùng quyền mặc định cho từng role", () => {
    const backendDefaults = {};
    for (const m of source.matchAll(/new\((\w+), \w+, "[^"]*",\s*"[^"]*", \[([^\]]*)\]/g)) {
      const key = constants[m[1]];
      for (const role of [...m[2].matchAll(/"(\w+)"/g)].map((r) => r[1])) {
        (backendDefaults[role] ||= []).push(key);
      }
    }
    for (const [role, keys] of Object.entries(backendDefaults)) {
      expect([...DEFAULT_ROLE_PERMISSIONS[role]].sort(), role).toEqual(keys.sort());
    }
    expect(Object.keys(backendDefaults).length).toBe(9);
  });
});
