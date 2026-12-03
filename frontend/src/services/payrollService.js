import api from "./api";

/** Tính lương (phòng nhân sự). */
const payrollService = {
  getSalaries: async () => (await api.get("/payroll/salaries")).data,
  saveSalary: async (userId, data) => (await api.put(`/payroll/salaries/${userId}`, data)).data,
  getPeriods: async () => (await api.get("/payroll/periods")).data,
  getPeriod: async (periodId) => (await api.get(`/payroll/periods/${periodId}`)).data,
  createPeriod: async (data) => (await api.post("/payroll/periods", data)).data,
  syncStaff: async (periodId) => (await api.post(`/payroll/periods/${periodId}/sync`)).data,
  updateItem: async (periodId, itemId, data) =>
    (await api.put(`/payroll/periods/${periodId}/items/${itemId}`, data)).data,
  approve: async (periodId) => (await api.post(`/payroll/periods/${periodId}/approve`)).data,
  reopen: async (periodId) => (await api.post(`/payroll/periods/${periodId}/reopen`)).data,
  markPaid: async (periodId) => (await api.post(`/payroll/periods/${periodId}/pay`)).data,
  deletePeriod: async (periodId) => (await api.delete(`/payroll/periods/${periodId}`)).data,
};

/**
 * Cùng công thức với backend (PayrollCalculator) để xem trước khi lưu:
 * gross = làm tròn(lương cơ bản × ngày công / ngày công chuẩn) + phụ cấp + thưởng; net = gross − khấu trừ.
 */
export function computePay({ baseSalary, allowance, workDays, standardWorkDays, bonus, deduction }) {
  const base = Number(baseSalary) || 0;
  const standard = Number(standardWorkDays) || 0;
  const prorated = standard > 0 ? Math.round((base * (Number(workDays) || 0)) / standard) : 0;
  const gross = prorated + (Number(allowance) || 0) + (Number(bonus) || 0);
  return { gross, net: gross - (Number(deduction) || 0) };
}

export const PAYROLL_STATUS_LABEL = Object.freeze({
  Draft: "Nháp",
  Approved: "Đã duyệt",
  Paid: "Đã chi",
});

export default payrollService;
