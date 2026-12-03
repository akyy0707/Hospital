import api from "./api";

/** Thu/chi (phòng kế toán). */
const financeService = {
  getSummary: async (from, to) => (await api.get("/reports/finance", { params: { from, to } })).data,
  getExpenseCategories: async () => (await api.get("/expenses/categories")).data,
  getExpenses: async (params = {}) => (await api.get("/expenses", { params })).data,
  createExpense: async (data) => (await api.post("/expenses", data)).data,
  updateExpense: async (expenseId, data) => (await api.put(`/expenses/${expenseId}`, data)).data,
  deleteExpense: async (expenseId) => (await api.delete(`/expenses/${expenseId}`)).data,
};

/** Ngày đầu tháng và hôm nay theo giờ máy, định dạng yyyy-mm-dd cho input type="date". */
export function currentMonthRange(now = new Date()) {
  const pad = (value) => String(value).padStart(2, "0");
  const format = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  return { from: format(new Date(now.getFullYear(), now.getMonth(), 1)), to: format(now) };
}

export default financeService;
