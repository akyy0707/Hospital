import { beforeEach, describe, expect, it, vi } from "vitest";

// Thay axios instance bằng mock để kiểm tra từng service gọi đúng endpoint.
vi.mock("./api", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn(), request: vi.fn() },
  };
});

const { default: api } = await import("./api");
const { default: roleService } = await import("./roleService");
const { default: payrollService } = await import("./payrollService");
const { default: financeService } = await import("./financeService");
const { default: billingService } = await import("./billingService");
const { default: contentService } = await import("./contentService");
const { loginUser, registerUser } = await import("./authService");

beforeEach(() => {
  for (const fn of Object.values(api)) fn.mockReset().mockResolvedValue({ data: { ok: true } });
});

describe("roleService", () => {
  it("lấy danh mục quyền và danh sách vai trò", async () => {
    await roleService.getPermissionCatalog();
    await roleService.getRoles();
    expect(api.get).toHaveBeenNthCalledWith(1, "/roles/permissions");
    expect(api.get).toHaveBeenNthCalledWith(2, "/roles");
  });

  it("tạo, sửa, xóa vai trò", async () => {
    const body = { roleName: "AUDITOR", permissions: ["reports.finance"] };
    await roleService.createRole(body);
    await roleService.updateRole(12, body);
    await roleService.deleteRole(12);
    expect(api.post).toHaveBeenCalledWith("/roles", body);
    expect(api.put).toHaveBeenCalledWith("/roles/12", body);
    expect(api.delete).toHaveBeenCalledWith("/roles/12");
  });

  it("trả về dữ liệu của response", async () => {
    api.get.mockResolvedValueOnce({ data: [{ roleId: 1 }] });
    expect(await roleService.getRoles()).toEqual([{ roleId: 1 }]);
  });
});

describe("payrollService", () => {
  it("hồ sơ lương", async () => {
    await payrollService.getSalaries();
    await payrollService.saveSalary(5, { baseSalary: 1 });
    expect(api.get).toHaveBeenCalledWith("/payroll/salaries");
    expect(api.put).toHaveBeenCalledWith("/payroll/salaries/5", { baseSalary: 1 });
  });

  it("quy trình bảng lương", async () => {
    await payrollService.createPeriod({ year: 2026, month: 12 });
    await payrollService.updateItem(3, 9, { workDays: 20 });
    await payrollService.approve(3);
    await payrollService.reopen(3);
    await payrollService.markPaid(3);
    await payrollService.syncStaff(3);
    await payrollService.deletePeriod(3);
    expect(api.post).toHaveBeenCalledWith("/payroll/periods", { year: 2026, month: 12 });
    expect(api.put).toHaveBeenCalledWith("/payroll/periods/3/items/9", { workDays: 20 });
    expect(api.post).toHaveBeenCalledWith("/payroll/periods/3/approve");
    expect(api.post).toHaveBeenCalledWith("/payroll/periods/3/reopen");
    expect(api.post).toHaveBeenCalledWith("/payroll/periods/3/pay");
    expect(api.post).toHaveBeenCalledWith("/payroll/periods/3/sync");
    expect(api.delete).toHaveBeenCalledWith("/payroll/periods/3");
  });
});

describe("financeService", () => {
  it("báo cáo thu chi theo khoảng ngày", async () => {
    await financeService.getSummary("2026-12-01", "2026-12-31");
    expect(api.get).toHaveBeenCalledWith("/reports/finance", { params: { from: "2026-12-01", to: "2026-12-31" } });
  });

  it("khoản chi", async () => {
    await financeService.getExpenses({ category: "Điện nước" });
    await financeService.createExpense({ amount: 1 });
    await financeService.updateExpense(4, { amount: 2 });
    await financeService.deleteExpense(4);
    expect(api.get).toHaveBeenCalledWith("/expenses", { params: { category: "Điện nước" } });
    expect(api.post).toHaveBeenCalledWith("/expenses", { amount: 1 });
    expect(api.put).toHaveBeenCalledWith("/expenses/4", { amount: 2 });
    expect(api.delete).toHaveBeenCalledWith("/expenses/4");
  });
});

describe("billingService", () => {
  it("mã nhận thuốc của bệnh nhân", async () => {
    await billingService.getMyMedicinePickup(77);
    expect(api.get).toHaveBeenCalledWith("/invoices/my/medicine-pickup/77");
  });

  it("thu ngân tra mã thanh toán", async () => {
    await billingService.lookupPaymentCode("HEALHUB-PAY:ABC");
    expect(api.get).toHaveBeenCalledWith("/invoices/lookup", { params: { code: "HEALHUB-PAY:ABC" } });
  });
});

describe("authService", () => {
  it("đăng nhập sai không chuyển về /login mà báo lỗi của backend", async () => {
    api.post.mockRejectedValueOnce({ response: { status: 401, data: { message: "Sai tài khoản hoặc mật khẩu." } } });
    await expect(loginUser({ usernameOrEmail: "a", password: "b" })).rejects.toThrow("Sai tài khoản hoặc mật khẩu.");
    expect(api.post).toHaveBeenCalledWith("/Auth/login", { usernameOrEmail: "a", password: "b" }, { skipAuthRedirect: true });
  });

  it("đăng ký trả về dữ liệu (kèm danh sách quyền)", async () => {
    api.post.mockResolvedValueOnce({ data: { token: "t", permissions: ["patient.portal"] } });
    expect(await registerUser({ username: "x" })).toEqual({ token: "t", permissions: ["patient.portal"] });
  });
});

describe("contentService", () => {
  it("trang công khai không chuyển hướng khi token hết hạn", async () => {
    await contentService.getNews(false);
    expect(api.request).toHaveBeenCalledWith(expect.objectContaining({ url: "/News/published", skipAuthRedirect: true }));
  });

  it("lưu bài viết mới dùng POST, bài cũ dùng PUT", async () => {
    await contentService.saveNews(null, { title: "A" });
    await contentService.saveHealthArticle(5, { title: "B" });
    expect(api.request).toHaveBeenNthCalledWith(1, expect.objectContaining({ url: "/News", method: "POST", data: { title: "A" } }));
    expect(api.request).toHaveBeenNthCalledWith(2, expect.objectContaining({ url: "/HealthArticles/5", method: "PUT" }));
  });
});
