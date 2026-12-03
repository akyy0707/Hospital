import { useCallback, useEffect, useState } from "react";
import AppSelect from "../../../components/AppSelect";
import financeService, { currentMonthRange } from "../../../services/financeService";
import { getApiErrorMessage } from "../../../services/api";
import { formatMoney } from "../../../utils/format";

const today = () => currentMonthRange().to;
const emptyForm = () => ({ expenseDate: today(), category: "", amount: "", description: "" });

/** Khoản chi khác: điện nước, vật tư, bảo trì... (lương và nhập thuốc được tính tự động). */
export default function ExpensesTab() {
  const [categories, setCategories] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [range, setRange] = useState(() => currentMonthRange());
  const [filter, setFilter] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);

  const load = useCallback(async (params) => {
    const data = await financeService.getExpenses(params);
    setExpenses(Array.isArray(data) ? data : []);
  }, []);

  useEffect(() => {
    const run = async () => {
      try {
        const [cats] = await Promise.all([financeService.getExpenseCategories(), load(currentMonthRange())]);
        setCategories(Array.isArray(cats) ? cats : []);
      } catch (error) {
        setNotice({ type: "danger", message: getApiErrorMessage(error, "Không tải được khoản chi.") });
      }
    };
    run();
  }, [load]);

  const reload = () => load({ ...range, category: filter || undefined });

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setNotice(null);
    const payload = { ...form, amount: Number(form.amount) };
    try {
      if (editingId) await financeService.updateExpense(editingId, payload);
      else await financeService.createExpense(payload);
      setForm(emptyForm());
      setEditingId(null);
      await reload();
      setNotice({ type: "success", message: editingId ? "Đã cập nhật khoản chi." : "Đã ghi nhận khoản chi." });
    } catch (error) {
      setNotice({ type: "danger", message: getApiErrorMessage(error, "Không lưu được khoản chi.") });
    } finally {
      setBusy(false);
    }
  };

  const edit = (expense) => {
    setEditingId(expense.expenseId);
    setForm({
      expenseDate: expense.expenseDate.slice(0, 10),
      category: expense.category,
      amount: String(expense.amount),
      description: expense.description,
    });
  };

  const remove = async (expense) => {
    if (!window.confirm(`Xóa khoản chi "${expense.description}"?`)) return;
    setBusy(true);
    try {
      await financeService.deleteExpense(expense.expenseId);
      await reload();
      setNotice({ type: "success", message: "Đã xóa khoản chi." });
    } catch (error) {
      setNotice({ type: "danger", message: getApiErrorMessage(error, "Không xóa được khoản chi.") });
    } finally {
      setBusy(false);
    }
  };

  const total = expenses.reduce((sum, item) => sum + item.amount, 0);

  return (
    <div className="row g-4">
      <div className="col-lg-4">
        <form className="card border-0 shadow-sm" onSubmit={submit}>
          <div className="card-body">
            <h2 className="h6 fw-bold">{editingId ? "Sửa khoản chi" : "Ghi nhận khoản chi"}</h2>
            <label className="form-label small" htmlFor="expense-date">Ngày chi</label>
            <input id="expense-date" type="date" className="form-control mb-2" required value={form.expenseDate}
              onChange={(e) => setForm({ ...form, expenseDate: e.target.value })} />
            <label className="form-label small" htmlFor="expense-category">Danh mục</label>
            <AppSelect id="expense-category" required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              <option value="">-- Chọn danh mục --</option>
              {categories.map((category) => <option key={category} value={category}>{category}</option>)}
            </AppSelect>
            <label className="form-label small mt-2" htmlFor="expense-amount">Số tiền</label>
            <input id="expense-amount" type="number" min="1" step="any" className="form-control mb-2" required value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })} />
            <label className="form-label small" htmlFor="expense-description">Nội dung</label>
            <textarea id="expense-description" className="form-control" rows="2" required maxLength={500} value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })} />
            <div className="d-flex gap-2 mt-3">
              <button type="submit" className="btn btn-primary" disabled={busy}>{editingId ? "Lưu" : "Thêm khoản chi"}</button>
              {editingId && (
                <button type="button" className="btn btn-light" onClick={() => { setEditingId(null); setForm(emptyForm()); }}>Hủy</button>
              )}
            </div>
          </div>
        </form>
      </div>
      <div className="col-lg-8">
        {notice && <div className={`alert alert-${notice.type}`}>{notice.message}</div>}
        <section className="card border-0 shadow-sm">
          <div className="card-body">
            <form className="d-flex flex-wrap align-items-end gap-2 mb-3" onSubmit={(e) => { e.preventDefault(); reload(); }}>
              <input type="date" className="form-control w-auto" aria-label="Từ ngày" value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} />
              <input type="date" className="form-control w-auto" aria-label="Đến ngày" value={range.to} onChange={(e) => setRange({ ...range, to: e.target.value })} />
              <AppSelect compact className="w-auto" aria-label="Lọc danh mục" value={filter} onChange={(e) => setFilter(e.target.value)}>
                <option value="">Tất cả danh mục</option>
                {categories.map((category) => <option key={category} value={category}>{category}</option>)}
              </AppSelect>
              <button type="submit" className="btn btn-outline-primary btn-sm">Lọc</button>
            </form>
            <div className="table-responsive">
              <table className="table align-middle mb-0">
                <thead className="table-light"><tr><th>Ngày</th><th>Danh mục</th><th>Nội dung</th><th className="text-end">Số tiền</th><th /></tr></thead>
                <tbody>
                  {expenses.length === 0 ? (
                    <tr><td colSpan="5" className="text-center text-secondary py-4">Chưa có khoản chi.</td></tr>
                  ) : expenses.map((expense) => (
                    <tr key={expense.expenseId}>
                      <td>{new Date(expense.expenseDate).toLocaleDateString("vi-VN")}</td>
                      <td>{expense.category}</td>
                      <td>{expense.description}</td>
                      <td className="text-end">{formatMoney(expense.amount)}</td>
                      <td className="text-end text-nowrap">
                        <button type="button" className="btn btn-sm btn-outline-primary me-1" onClick={() => edit(expense)}>Sửa</button>
                        <button type="button" className="btn btn-sm btn-outline-danger" disabled={busy} onClick={() => remove(expense)}>Xóa</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot><tr className="fw-bold"><td colSpan="3">Tổng</td><td className="text-end">{formatMoney(total)}</td><td /></tr></tfoot>
              </table>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
