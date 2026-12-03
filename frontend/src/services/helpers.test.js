import { describe, expect, it } from "vitest";
import { PAYROLL_STATUS_LABEL, computePay } from "./payrollService";
import { groupPermissions, isValidRoleName, normalizeRoleName } from "./roleService";
import { currentMonthRange } from "./financeService";
import { getApiErrorMessage } from "./api";

describe("computePay (khớp PayrollCalculator của backend)", () => {
  it.each([
    [{ baseSalary: 10_000_000, allowance: 0, workDays: 26, standardWorkDays: 26, bonus: 0, deduction: 0 }, 10_000_000, 10_000_000],
    [{ baseSalary: 10_000_000, allowance: 1_000_000, workDays: 13, standardWorkDays: 26, bonus: 0, deduction: 0 }, 6_000_000, 6_000_000],
    [{ baseSalary: 10_000_000, allowance: 500_000, workDays: 26, standardWorkDays: 26, bonus: 2_000_000, deduction: 1_500_000 }, 12_500_000, 11_000_000],
    [{ baseSalary: 10_000_000, allowance: 0, workDays: 1, standardWorkDays: 3, bonus: 0, deduction: 0 }, 3_333_333, 3_333_333],
  ])("trường hợp %#", (input, gross, net) => {
    expect(computePay(input)).toEqual({ gross, net });
  });

  it("nhận giá trị chuỗi từ ô nhập", () => {
    expect(computePay({ baseSalary: "9100000", allowance: "500000", workDays: "13", standardWorkDays: "26", bonus: "", deduction: "50000" }))
      .toEqual({ gross: 5_050_000, net: 5_000_000 });
  });

  it("ngày công chuẩn bằng 0 thì không chia cho 0", () => {
    expect(computePay({ baseSalary: 1000, allowance: 200, workDays: 5, standardWorkDays: 0 }).gross).toBe(200);
  });

  it("có nhãn tiếng Việt cho mọi trạng thái bảng lương", () => {
    expect(PAYROLL_STATUS_LABEL).toEqual({ Draft: "Nháp", Approved: "Đã duyệt", Paid: "Đã chi" });
  });
});

describe("roleService helpers", () => {
  it("gom quyền theo nhóm, giữ thứ tự", () => {
    const groups = groupPermissions([
      { key: "a.x", group: "A" }, { key: "b.x", group: "B" }, { key: "a.y", group: "A" },
    ]);
    expect(groups.map((g) => g.name)).toEqual(["A", "B"]);
    expect(groups[0].permissions.map((p) => p.key)).toEqual(["a.x", "a.y"]);
  });

  it("danh mục rỗng cho kết quả rỗng", () => {
    expect(groupPermissions(undefined)).toEqual([]);
  });

  it.each([
    ["head nurse", "HEAD_NURSE"],
    ["Điều-dưỡng trưởng", "DIEU_DUONG_TRUONG"],
    ["  auditor!! ", "AUDITOR"],
    ["kế toán 2", "KE_TOAN_2"],
  ])("chuẩn hóa mã vai trò %s → %s", (input, expected) => {
    expect(normalizeRoleName(input)).toBe(expected);
  });

  it("đang gõ thì giữ gạch dưới cuối để gõ được từ tiếp theo", () => {
    expect(normalizeRoleName("head ", { typing: true })).toBe("HEAD_");
    expect(normalizeRoleName("head ")).toBe("HEAD");
  });

  it.each([
    ["HEAD_NURSE", true],
    ["AB", false],
    ["1ROLE", false],
    ["ADMIN", false],
  ])("mã %s hợp lệ: %s", (name, expected) => {
    expect(isValidRoleName(name)).toBe(expected);
  });
});

describe("currentMonthRange", () => {
  it("từ ngày 1 đến hôm nay", () => {
    expect(currentMonthRange(new Date(2026, 11, 3))).toEqual({ from: "2026-12-01", to: "2026-12-03" });
  });

  it("đệm số 0 cho tháng và ngày", () => {
    expect(currentMonthRange(new Date(2026, 0, 9))).toEqual({ from: "2026-01-01", to: "2026-01-09" });
  });
});

describe("getApiErrorMessage", () => {
  it("lấy message của backend", () => {
    expect(getApiErrorMessage({ response: { data: { message: "Hết hạn" } } })).toBe("Hết hạn");
  });

  it("lấy title của ProblemDetails", () => {
    expect(getApiErrorMessage({ response: { data: { title: "Bad Request" } } })).toBe("Bad Request");
  });

  it("body là chuỗi thì dùng luôn", () => {
    expect(getApiErrorMessage({ response: { data: "Sai mật khẩu" } })).toBe("Sai mật khẩu");
  });

  it("có response nhưng không có nội dung thì dùng câu mặc định", () => {
    expect(getApiErrorMessage({ response: { status: 500 } }, "Lỗi máy chủ")).toBe("Lỗi máy chủ");
  });

  it("lỗi mạng (không có response) dùng message của axios", () => {
    expect(getApiErrorMessage({ message: "Network Error" })).toBe("Network Error");
  });
});
