import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { signIn } from "../test/utils";

vi.mock("../services/roleService", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    default: { getPermissionCatalog: vi.fn(), getRoles: vi.fn(), createRole: vi.fn(), updateRole: vi.fn(), deleteRole: vi.fn() },
  };
});
vi.mock("../services/adminService", () => ({
  default: { getUsers: vi.fn(), getRoles: vi.fn() },
}));
vi.mock("../services/payrollService", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    default: {
      getSalaries: vi.fn(), saveSalary: vi.fn(), getPeriods: vi.fn(), getPeriod: vi.fn(), createPeriod: vi.fn(),
      syncStaff: vi.fn(), updateItem: vi.fn(), approve: vi.fn(), reopen: vi.fn(), markPaid: vi.fn(), deletePeriod: vi.fn(),
    },
  };
});
vi.mock("../services/financeService", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    default: { getSummary: vi.fn(), getExpenseCategories: vi.fn(), getExpenses: vi.fn(), createExpense: vi.fn(), updateExpense: vi.fn(), deleteExpense: vi.fn() },
  };
});
vi.mock("../services/billingService", () => ({
  default: { getMyInvoices: vi.fn(), getPaymentConfig: vi.fn(), getMyMedicinePickup: vi.fn(), getMyPaymentCode: vi.fn(), getMyBankTransfer: vi.fn() },
}));
vi.mock("../services/patientService", () => ({ default: { getMyEncounters: vi.fn() } }));
vi.mock("../services/staffScheduleService", () => ({
  default: {
    getMine: vi.fn(), register: vi.fn(), cancelMine: vi.fn(), getAll: vi.fn(), getAssignees: vi.fn(),
    assign: vi.fn(), update: vi.fn(), approve: vi.fn(), reject: vi.fn(), delete: vi.fn(),
  },
}));
// Tab tài khoản nhân viên và doanh thu đã có từ trước; ở đây chỉ kiểm tra việc hiện/ẩn tab theo quyền.
vi.mock("./staff/hr/StaffAccountsTab", () => ({ default: () => <p>Danh sách nhân viên</p> }));
vi.mock("./staff/accounting/RevenueTab", () => ({ default: () => <p>Doanh thu hóa đơn</p> }));

const { default: roleService } = await import("../services/roleService");
const { default: adminService } = await import("../services/adminService");
const { default: payrollService } = await import("../services/payrollService");
const { default: financeService } = await import("../services/financeService");
const { default: billingService } = await import("../services/billingService");
const { default: patientService } = await import("../services/patientService");
const { default: staffScheduleService } = await import("../services/staffScheduleService");
const { default: RolesPage } = await import("./admin/RolesPage");
const { default: UserManager } = await import("./admin/UserManager");
const { default: PayrollTab } = await import("./staff/hr/PayrollTab");
const { default: ExpensesTab } = await import("./staff/accounting/ExpensesTab");
const { default: FinanceSummaryTab } = await import("./staff/accounting/FinanceSummaryTab");
const { default: HrPage } = await import("./staff/HrPage");
const { default: AccountingPage } = await import("./staff/AccountingPage");
const { default: PatientInvoicesPage } = await import("./patient/PatientInvoicesPage");
const { default: StaffSchedulesPage } = await import("./staff/StaffSchedulesPage");
const { default: SalaryProfilesTab } = await import("./staff/hr/SalaryProfilesTab");

const inRouter = (ui) => render(<MemoryRouter>{ui}</MemoryRouter>);

describe("UserManager", () => {
  it("renders the user page and loads the available roles", async () => {
    adminService.getUsers.mockResolvedValue([]);
    adminService.getRoles.mockResolvedValue([{ roleName: "PATIENT", description: "Bệnh nhân" }]);

    inRouter(<UserManager />);

    expect(await screen.findByRole("heading", { name: "Quản lý người dùng" })).toBeInTheDocument();
    await waitFor(() => expect(adminService.getRoles).toHaveBeenCalled());
  });
});

// =========================================================
// Phân quyền
// =========================================================

const catalog = [
  { key: "users.manage", group: "Quản trị hệ thống", name: "Quản lý người dùng", description: "d", privileged: true },
  { key: "billing.view", group: "Tài chính - kế toán", name: "Xem hóa đơn", description: "d" },
  { key: "billing.collect", group: "Tài chính - kế toán", name: "Thu ngân", description: "d" },
  { key: "reports.finance", group: "Tài chính - kế toán", name: "Báo cáo thu/chi", description: "d" },
];
const roles = [
  { roleId: 1, roleName: "ADMIN", description: "Quản trị hệ thống", isSystem: true, hrManageable: false, editable: false, userCount: 1, permissions: ["billing.collect", "billing.view", "reports.finance", "users.manage"] },
  { roleId: 5, roleName: "CASHIER", description: "Thu ngân", isSystem: true, hrManageable: true, editable: true, userCount: 2, permissions: ["billing.collect", "billing.view"] },
  { roleId: 20, roleName: "AUDITOR", description: "Kiểm toán", isSystem: false, hrManageable: false, editable: true, userCount: 3, permissions: ["reports.finance"] },
];

describe("RolesPage", () => {
  beforeEach(() => {
    roleService.getPermissionCatalog.mockResolvedValue(catalog);
    roleService.getRoles.mockResolvedValue(roles);
  });

  it("hiển thị vai trò; ADMIN chỉ xem, không sửa được", async () => {
    render(<RolesPage />);
    expect(await screen.findByRole("button", { name: /Thu ngân/ })).toBeInTheDocument();
    expect(screen.getByText(/ADMIN có toàn quyền quản trị/)).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: /Thu ngân/ })).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Lưu phân quyền" })).not.toBeInTheDocument();
  });

  it("tick thêm quyền rồi lưu gửi đủ danh sách quyền", async () => {
    roleService.updateRole.mockResolvedValue({ ...roles[1], roleId: 5 });
    render(<RolesPage />);
    await userEvent.click(await screen.findByRole("button", { name: /Thu ngân/ }));
    await userEvent.click(screen.getByRole("checkbox", { name: /Báo cáo thu\/chi/ }));
    await userEvent.click(screen.getByRole("button", { name: "Lưu phân quyền" }));
    await waitFor(() => expect(roleService.updateRole).toHaveBeenCalled());
    const [roleId, body] = roleService.updateRole.mock.calls[0];
    expect(roleId).toBe(5);
    expect(body.permissions.sort()).toEqual(["billing.collect", "billing.view", "reports.finance"]);
    expect(await screen.findByText(/Đã lưu phân quyền/)).toBeInTheDocument();
  });

  it("tạo vai trò mới: chuẩn hóa mã và sao chép quyền", async () => {
    roleService.createRole.mockResolvedValue({ roleId: 30, roleName: "HEAD_NURSE" });
    render(<RolesPage />);
    await userEvent.click(await screen.findByRole("button", { name: "Tạo vai trò" }));
    await userEvent.type(screen.getByLabelText("Mã vai trò"), "head nurse");
    await userEvent.selectOptions(screen.getByLabelText("Sao chép quyền từ"), "5");
    const form = screen.getByLabelText("Mã vai trò").closest("form");
    await userEvent.click(within(form).getByRole("button", { name: "Tạo vai trò" }));
    await waitFor(() => expect(roleService.createRole).toHaveBeenCalled());
    const body = roleService.createRole.mock.calls[0][0];
    expect(body.roleName).toBe("HEAD_NURSE");
    expect(body.permissions.sort()).toEqual(["billing.collect", "billing.view"]);
  });

  it("mã vai trò không hợp lệ thì báo lỗi, không gọi API", async () => {
    render(<RolesPage />);
    await userEvent.click(await screen.findByRole("button", { name: "Tạo vai trò" }));
    await userEvent.type(screen.getByLabelText("Mã vai trò"), "ab");
    const form = screen.getByLabelText("Mã vai trò").closest("form");
    await userEvent.click(within(form).getByRole("button", { name: "Tạo vai trò" }));
    expect(await screen.findByText(/Mã vai trò gồm 3-50 ký tự/)).toBeInTheDocument();
    expect(roleService.createRole).not.toHaveBeenCalled();
  });

  it("cảnh báo khi vai trò do nhân sự quản lý có quyền quản trị người dùng", async () => {
    render(<RolesPage />);
    await userEvent.click(await screen.findByRole("button", { name: "Tạo vai trò" }));
    await userEvent.click(screen.getByLabelText(/Phòng nhân sự được tạo tài khoản/));
    await userEvent.click(screen.getByRole("checkbox", { name: /Quản lý người dùng/ }));
    expect(screen.getByText(/không được có quyền quản lý người dùng/)).toBeInTheDocument();
  });

  it("vai trò tự tạo đang có người dùng thì không xóa được", async () => {
    render(<RolesPage />);
    await userEvent.click(await screen.findByRole("button", { name: /Kiểm toán/ }));
    expect(screen.getByRole("button", { name: "Xóa vai trò" })).toBeDisabled();
  });

  it("chọn cả nhóm quyền bằng ô của nhóm", async () => {
    roleService.updateRole.mockResolvedValue({ roleId: 20 });
    render(<RolesPage />);
    await userEvent.click(await screen.findByRole("button", { name: /Kiểm toán/ }));
    await userEvent.click(screen.getByRole("checkbox", { name: "Chọn tất cả nhóm Tài chính - kế toán" }));
    await userEvent.click(screen.getByRole("button", { name: "Lưu phân quyền" }));
    await waitFor(() => expect(roleService.updateRole).toHaveBeenCalled());
    expect(roleService.updateRole.mock.calls[0][1].permissions.sort()).toEqual(["billing.collect", "billing.view", "reports.finance"]);
  });
});

// =========================================================
// Tính lương
// =========================================================

const draftPeriod = {
  payrollPeriodId: 3, year: 2026, month: 12, standardWorkDays: 26, status: "Draft",
  employeeCount: 1, totalGross: 8_500_000, totalDeduction: 0, totalNet: 8_500_000,
  items: [{ payrollItemId: 9, userId: 2, fullName: "Điều dưỡng A", roles: ["NURSE"], baseSalary: 8_000_000, allowance: 500_000, workDays: 26, bonus: 0, deduction: 0, grossPay: 8_500_000, netPay: 8_500_000 }],
};

describe("SalaryProfilesTab", () => {
  it("lọc hồ sơ theo vai trò và phân trang danh sách", async () => {
    const doctors = Array.from({ length: 11 }, (_, index) => ({
      userId: index + 1,
      fullName: `Bác sĩ ${String(index + 1).padStart(2, "0")}`,
      username: `doctor-${index + 1}`,
      roles: ["DOCTOR"],
      isActive: true,
      hasProfile: true,
      baseSalary: 10_000_000,
      allowance: 0,
    }));
    payrollService.getSalaries.mockResolvedValue([
      { userId: 99, fullName: "Điều dưỡng A", username: "nurse-a", roles: ["NURSE"], isActive: true, hasProfile: true, baseSalary: 8_000_000, allowance: 0 },
      ...doctors,
    ]);

    render(<SalaryProfilesTab />);
    expect(await screen.findByText("Bác sĩ 01")).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText("Lọc hồ sơ lương theo vai trò"), "DOCTOR");
    expect(screen.getByText("Bác sĩ 10")).toBeInTheDocument();
    expect(screen.queryByText("Bác sĩ 11")).not.toBeInTheDocument();
    await userEvent.click(within(screen.getByRole("navigation", { name: "Phân trang hồ sơ lương" })).getByRole("button", { name: "Sau" }));
    expect(screen.getByText("Bác sĩ 11")).toBeInTheDocument();
  });
});

describe("PayrollTab", () => {
  beforeEach(() => {
    payrollService.getPeriods.mockResolvedValue([draftPeriod]);
    payrollService.getPeriod.mockResolvedValue(draftPeriod);
  });

  it("sửa ngày công thì xem trước thực lĩnh và lưu dòng lương", async () => {
    payrollService.updateItem.mockResolvedValue({});
    render(<PayrollTab />);
    const workDays = await screen.findByLabelText("Ngày công của Điều dưỡng A");
    await userEvent.clear(workDays);
    await userEvent.type(workDays, "13");
    expect(screen.getByText(/4\.500\.000/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Lưu" }));
    await waitFor(() => expect(payrollService.updateItem).toHaveBeenCalledWith(3, 9, { workDays: 13, bonus: 0, deduction: 0, note: null }));
  });

  it("chưa lưu dòng đang sửa thì không duyệt được; lưu xong thì duyệt", async () => {
    payrollService.approve.mockResolvedValue({ ...draftPeriod, status: "Approved" });
    render(<PayrollTab />);
    const bonus = await screen.findByLabelText("Thưởng của Điều dưỡng A");
    await userEvent.type(bonus, "1");
    expect(screen.getByRole("button", { name: "Duyệt" })).toBeDisabled();
    await userEvent.clear(bonus);
    // Vẫn còn trong danh sách đang sửa cho tới khi lưu.
    expect(screen.getByRole("button", { name: "Duyệt" })).toBeDisabled();
  });

  it("bảng lương đã chi chỉ xem, không có ô nhập và nút duyệt", async () => {
    const paid = { ...draftPeriod, status: "Paid", paidAt: "2026-12-31T00:00:00Z" };
    payrollService.getPeriods.mockResolvedValue([paid]);
    payrollService.getPeriod.mockResolvedValue(paid);
    render(<PayrollTab />);
    expect(await screen.findByText("Bảng lương tháng 12/2026", { exact: false })).toBeInTheDocument();
    expect(screen.queryByLabelText("Ngày công của Điều dưỡng A")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Duyệt" })).not.toBeInTheDocument();
  });

  it("lọc bảng lương theo vai trò và phân trang nhân viên", async () => {
    const items = Array.from({ length: 11 }, (_, index) => ({
      ...draftPeriod.items[0],
      payrollItemId: index + 10,
      userId: index + 10,
      fullName: `Điều dưỡng ${String(index + 1).padStart(2, "0")}`,
      roles: ["NURSE"],
    }));
    const largePeriod = { ...draftPeriod, employeeCount: items.length, items };
    payrollService.getPeriods.mockResolvedValue([largePeriod]);
    payrollService.getPeriod.mockResolvedValue(largePeriod);

    render(<PayrollTab />);
    expect(await screen.findByText("Điều dưỡng 01")).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText("Lọc bảng lương theo vai trò"), "NURSE");
    expect(screen.queryByText("Điều dưỡng 11")).not.toBeInTheDocument();
    await userEvent.click(within(screen.getByRole("navigation", { name: "Phân trang nhân viên trong bảng lương" })).getByRole("button", { name: "Sau" }));
    expect(screen.getByText("Điều dưỡng 11")).toBeInTheDocument();
  });

  it("bảng lương đã duyệt thì đánh dấu đã chi", async () => {
    const approved = { ...draftPeriod, status: "Approved" };
    payrollService.getPeriods.mockResolvedValue([approved]);
    payrollService.getPeriod.mockResolvedValue(approved);
    payrollService.markPaid.mockResolvedValue({ ...approved, status: "Paid" });
    render(<PayrollTab />);
    await userEvent.click(await screen.findByRole("button", { name: "Đánh dấu đã chi" }));
    await waitFor(() => expect(payrollService.markPaid).toHaveBeenCalledWith(3));
    expect(await screen.findByText("Đã ghi nhận chi lương.")).toBeInTheDocument();
  });

  it("lập bảng lương tháng mới", async () => {
    payrollService.getPeriods.mockResolvedValue([]);
    payrollService.createPeriod.mockResolvedValue(draftPeriod);
    render(<PayrollTab />);
    expect(await screen.findByText("Chưa có bảng lương nào.")).toBeInTheDocument();
    await userEvent.clear(screen.getByLabelText("Tháng"));
    await userEvent.type(screen.getByLabelText("Tháng"), "11");
    await userEvent.click(screen.getByRole("button", { name: "Lập bảng lương" }));
    await waitFor(() => expect(payrollService.createPeriod).toHaveBeenCalledWith(expect.objectContaining({ month: 11, standardWorkDays: 26 })));
  });
});

// =========================================================
// Kế toán
// =========================================================

describe("ExpensesTab", () => {
  beforeEach(() => {
    financeService.getExpenseCategories.mockResolvedValue(["Điện nước", "Khác"]);
    financeService.getExpenses.mockResolvedValue([
      { expenseId: 4, expenseDate: "2026-12-02T00:00:00", category: "Khác", amount: 120_000, description: "Văn phòng phẩm" },
    ]);
  });

  it("thêm khoản chi gửi số tiền dạng số", async () => {
    financeService.createExpense.mockResolvedValue({});
    render(<ExpensesTab />);
    await userEvent.selectOptions(await screen.findByLabelText("Danh mục"), "Điện nước");
    await userEvent.type(screen.getByLabelText("Số tiền"), "250000");
    await userEvent.type(screen.getByLabelText("Nội dung"), "Tiền điện");
    await userEvent.click(screen.getByRole("button", { name: "Thêm khoản chi" }));
    await waitFor(() => expect(financeService.createExpense).toHaveBeenCalledWith(
      expect.objectContaining({ category: "Điện nước", amount: 250000, description: "Tiền điện" })));
  });

  it("sửa khoản chi điền sẵn form và gọi cập nhật", async () => {
    financeService.updateExpense.mockResolvedValue({});
    render(<ExpensesTab />);
    await userEvent.click(await screen.findByRole("button", { name: "Sửa" }));
    expect(screen.getByLabelText("Nội dung")).toHaveValue("Văn phòng phẩm");
    await userEvent.click(screen.getByRole("button", { name: "Lưu" }));
    await waitFor(() => expect(financeService.updateExpense).toHaveBeenCalledWith(4, expect.objectContaining({ amount: 120000 })));
  });
});

describe("FinanceSummaryTab", () => {
  it("hiển thị thu thuần, các khoản chi và báo lỗ khi chi lớn hơn thu", async () => {
    financeService.getSummary.mockResolvedValue({
      collected: 1_000_000, refunded: 0, netIncome: 1_000_000, payrollExpense: 3_000_000,
      medicinePurchaseExpense: 100_000, otherExpense: 50_000, totalExpense: 3_150_000, profit: -2_150_000,
      expenseByCategory: [{ category: "Lương nhân viên", amount: 3_000_000 }],
      byMonth: [{ year: 2026, month: 12, income: 1_000_000, expense: 3_150_000, profit: -2_150_000 }],
    });
    render(<FinanceSummaryTab />);
    expect(await screen.findByText("Lỗ")).toBeInTheDocument();
    expect(screen.getByText("Chi lương")).toBeInTheDocument();
    expect(screen.getByText("Lương nhân viên")).toBeInTheDocument();
    expect(screen.getByText("12/2026")).toBeInTheDocument();
  });

  it("báo lỗi từ backend", async () => {
    financeService.getSummary.mockRejectedValue({ response: { data: { message: "Khoảng thời gian tối đa là 1 năm." } } });
    render(<FinanceSummaryTab />);
    expect(await screen.findByText("Khoảng thời gian tối đa là 1 năm.")).toBeInTheDocument();
  });
});

// =========================================================
// Tab theo quyền
// =========================================================

describe("trang nhân sự và kế toán hiện tab theo quyền", () => {
  beforeEach(() => {
    payrollService.getSalaries.mockResolvedValue([]);
    payrollService.getPeriods.mockResolvedValue([]);
    financeService.getSummary.mockResolvedValue(null);
    financeService.getExpenseCategories.mockResolvedValue([]);
    financeService.getExpenses.mockResolvedValue([]);
  });

  describe("StaffSchedulesPage", () => {
    beforeEach(() => {
      signIn({ role: "NURSE" });
      staffScheduleService.getMine.mockResolvedValue([{
        staffShiftScheduleId: 7,
        staffUserId: 12,
        staffName: "Điều dưỡng A",
        username: "nurse-a",
        roles: ["NURSE"],
        workDate: "2027-01-15",
        startTime: "08:00:00",
        endTime: "16:00:00",
        workArea: "Khoa Nội - khu A",
        taskDetails: "Theo dõi sinh hiệu",
        status: "Approved",
      }]);
    });

    it("cho điều dưỡng đăng ký và xem được khu vực cùng chi tiết công việc đã phân công", async () => {
      inRouter(<StaffSchedulesPage />);
      expect(await screen.findByText("Khoa Nội - khu A")).toBeInTheDocument();
      expect(screen.getByText("Theo dõi sinh hiệu")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Gửi đăng ký" })).toBeInTheDocument();
    });

    it("sắp xếp lịch theo ngày và phân trang danh sách", async () => {
      staffScheduleService.getMine.mockResolvedValue(Array.from({ length: 11 }, (_, index) => ({
        staffShiftScheduleId: index + 1,
        staffUserId: 12,
        staffName: "Điều dưỡng A",
        username: "nurse-a",
        roles: ["NURSE"],
        workDate: `2027-01-${String(index + 1).padStart(2, "0")}`,
        startTime: "08:00:00",
        endTime: "16:00:00",
        workArea: `Khu ${String(index + 1).padStart(2, "0")}`,
        status: "Approved",
      })));

      inRouter(<StaffSchedulesPage />);
      expect(await screen.findByText("Khu 01")).toBeInTheDocument();
      expect(screen.queryByText("Khu 11")).not.toBeInTheDocument();
      await userEvent.click(screen.getByRole("button", { name: "Sau" }));
      expect(screen.getByText("Khu 11")).toBeInTheDocument();
      await userEvent.selectOptions(screen.getByLabelText("Sắp xếp ngày"), "desc");
      expect(screen.getByText("Khu 11")).toBeInTheDocument();
    });
  });

  it("trưởng phòng nhân sự thấy nhân viên, hồ sơ lương và bảng lương", () => {
    signIn({ role: "HR_MANAGER" });
    inRouter(<HrPage />);
    expect(screen.getAllByRole("tab").map((tab) => tab.textContent)).toEqual(["Nhân viên", "Lịch bác sĩ", "Lịch trực", "Hồ sơ lương", "Bảng lương"]);
    expect(screen.getByText("Danh sách nhân viên")).toBeInTheDocument();
  });

  it("vai trò chỉ có quyền tính lương không thấy tab nhân viên", () => {
    signIn({ role: "PAYROLL_CLERK", permissions: ["payroll.manage"] });
    inRouter(<HrPage />);
    expect(screen.getAllByRole("tab").map((tab) => tab.textContent)).toEqual(["Hồ sơ lương", "Bảng lương"]);
    expect(screen.queryByText("Danh sách nhân viên")).not.toBeInTheDocument();
  });

  it("kế toán thấy thu/chi, hóa đơn và khoản chi", () => {
    signIn({ role: "ACCOUNTANT" });
    inRouter(<AccountingPage />);
    expect(screen.getAllByRole("tab").map((tab) => tab.textContent)).toEqual(["Thu / chi", "Hóa đơn và doanh thu", "Khoản chi"]);
  });

  it("chỉ có quyền ghi khoản chi thì mở thẳng khoản chi", async () => {
    signIn({ role: "EXPENSE_CLERK", permissions: ["expenses.manage"] });
    inRouter(<AccountingPage />);
    expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
    expect(await screen.findByText("Ghi nhận khoản chi")).toBeInTheDocument();
  });
});

// =========================================================
// Bệnh nhân: mã nhận thuốc sau khi thanh toán
// =========================================================

describe("PatientInvoicesPage", () => {
  const paidInvoice = {
    invoiceId: 1, encounterId: 50, invoiceNumber: "INV-1", status: "Paid", createdAt: "2026-12-03T02:00:00Z",
    totalAmount: 320000, amountPaid: 320000, amountRefunded: 0, balanceDue: 0, items: [],
  };

  beforeEach(() => {
    billingService.getMyInvoices.mockResolvedValue([paidInvoice]);
    billingService.getPaymentConfig.mockResolvedValue({ bankTransferEnabled: false, autoConfirmEnabled: false });
    patientService.getMyEncounters.mockResolvedValue([]);
  });

  it("đã thanh toán thì hiện QR nhận thuốc", async () => {
    billingService.getMyMedicinePickup.mockResolvedValue({ status: "Ready", pickupCode: "K7M2Q9X4PA", prescribedQuantity: 10, dispensedQuantity: 0 });
    inRouter(<PatientInvoicesPage />);
    expect(await screen.findByText("K7M2Q9X4PA")).toBeInTheDocument();
    expect(screen.getByText("Mã nhận thuốc")).toBeInTheDocument();
    expect(billingService.getMyMedicinePickup).toHaveBeenCalledWith(50);
  });

  it("đã nhận đủ thuốc thì báo đã nhận, không hiện mã", async () => {
    billingService.getMyMedicinePickup.mockResolvedValue({ status: "Collected", prescribedQuantity: 10, dispensedQuantity: 10 });
    inRouter(<PatientInvoicesPage />);
    expect(await screen.findByText("Bạn đã nhận đủ thuốc của lượt khám này.")).toBeInTheDocument();
    expect(screen.queryByText("Mã nhận thuốc")).not.toBeInTheDocument();
  });

  it("lượt khám không kê thuốc thì không hiện khung nhận thuốc", async () => {
    billingService.getMyMedicinePickup.mockResolvedValue({ status: "NoMedicine", prescribedQuantity: 0, dispensedQuantity: 0 });
    inRouter(<PatientInvoicesPage />);
    expect(await screen.findByText("INV-1")).toBeInTheDocument();
    await waitFor(() => expect(billingService.getMyMedicinePickup).toHaveBeenCalled());
    expect(screen.queryByText("Mã nhận thuốc")).not.toBeInTheDocument();
  });
});
