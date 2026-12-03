import { useCallback, useEffect, useState } from "react";
import financeService, { currentMonthRange } from "../../../services/financeService";
import { getApiErrorMessage } from "../../../services/api";
import { formatMoney } from "../../../utils/format";

function Stat({ label, value, tone = "dark", hint }) {
  return (
    <div className="col-6 col-lg-3">
      <div className="card border-0 shadow-sm h-100">
        <div className="card-body">
          <div className="small text-secondary">{label}</div>
          <div className={`h5 fw-bold mb-0 text-${tone}`}>{formatMoney(value)}</div>
          {hint && <div className="small text-secondary mt-1">{hint}</div>}
        </div>
      </div>
    </div>
  );
}

/** Báo cáo thu/chi: thu thuần, chi lương, chi nhập thuốc, chi khác, lãi/lỗ và theo tháng. */
export default function FinanceSummaryTab() {
  const [range, setRange] = useState(() => currentMonthRange());
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async ({ from, to }) => {
    setLoading(true);
    setError("");
    try {
      setSummary(await financeService.getSummary(from, to));
    } catch (err) {
      setError(getApiErrorMessage(err, "Không tải được báo cáo thu chi."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const run = async () => {
      await load(currentMonthRange());
    };
    run();
  }, [load]);

  const submit = (event) => {
    event.preventDefault();
    load(range);
  };

  const maxCategory = Math.max(1, ...(summary?.expenseByCategory || []).map((item) => item.amount));

  return (
    <div>
      <form className="d-flex flex-wrap align-items-end gap-2 mb-4" onSubmit={submit}>
        <div>
          <label className="form-label small" htmlFor="finance-from">Từ ngày</label>
          <input id="finance-from" type="date" className="form-control" value={range.from}
            onChange={(e) => setRange({ ...range, from: e.target.value })} required />
        </div>
        <div>
          <label className="form-label small" htmlFor="finance-to">Đến ngày</label>
          <input id="finance-to" type="date" className="form-control" value={range.to}
            onChange={(e) => setRange({ ...range, to: e.target.value })} required />
        </div>
        <button type="submit" className="btn btn-primary" disabled={loading}>Xem báo cáo</button>
      </form>

      {error && <div className="alert alert-danger">{error}</div>}
      {loading && !summary ? (
        <div className="text-center py-5"><div className="spinner-border text-primary" role="status" /></div>
      ) : summary && (
        <>
          <div className="row g-3 mb-4">
            <Stat label="Thu thuần" value={summary.netIncome} tone="success"
              hint={`Thu ${formatMoney(summary.collected)} · hoàn ${formatMoney(summary.refunded)}`} />
            <Stat label="Tổng chi" value={summary.totalExpense} tone="danger" />
            <Stat label={summary.profit >= 0 ? "Lãi" : "Lỗ"} value={summary.profit} tone={summary.profit >= 0 ? "primary" : "danger"} />
            <Stat label="Chi lương" value={summary.payrollExpense} hint="Bảng lương đã chi trong kỳ" />
            <Stat label="Chi nhập thuốc" value={summary.medicinePurchaseExpense} hint="Số lượng nhập × giá nhập lô" />
            <Stat label="Chi khác" value={summary.otherExpense} hint="Do kế toán ghi nhận" />
          </div>

          <div className="row g-4">
            <div className="col-lg-5">
              <section className="card border-0 shadow-sm h-100">
                <div className="card-body">
                  <h2 className="h6 fw-bold">Chi theo danh mục</h2>
                  {summary.expenseByCategory.length === 0 ? (
                    <p className="text-secondary small mb-0">Không có khoản chi trong kỳ.</p>
                  ) : summary.expenseByCategory.map((item) => (
                    <div key={item.category} className="mb-2">
                      <div className="d-flex justify-content-between small"><span>{item.category}</span><strong>{formatMoney(item.amount)}</strong></div>
                      <div className="progress" style={{ height: 6 }} role="presentation">
                        <div className="progress-bar bg-danger" style={{ width: `${(item.amount / maxCategory) * 100}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
            <div className="col-lg-7">
              <section className="card border-0 shadow-sm h-100">
                <div className="card-body">
                  <h2 className="h6 fw-bold">Theo tháng</h2>
                  <div className="table-responsive">
                    <table className="table table-sm mb-0">
                      <thead><tr><th>Tháng</th><th className="text-end">Thu</th><th className="text-end">Chi</th><th className="text-end">Lãi/lỗ</th></tr></thead>
                      <tbody>
                        {summary.byMonth.map((row) => (
                          <tr key={`${row.year}-${row.month}`}>
                            <td>{row.month}/{row.year}</td>
                            <td className="text-end">{formatMoney(row.income)}</td>
                            <td className="text-end">{formatMoney(row.expense)}</td>
                            <td className={`text-end fw-bold ${row.profit < 0 ? "text-danger" : "text-success"}`}>{formatMoney(row.profit)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </section>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
