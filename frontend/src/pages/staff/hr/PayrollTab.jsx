import { useCallback, useEffect, useState } from "react";
import payrollService, { PAYROLL_STATUS_LABEL, computePay } from "../../../services/payrollService";
import { getApiErrorMessage } from "../../../services/api";
import { formatMoney } from "../../../utils/format";

const STATUS_CLASS = { Draft: "text-bg-warning", Approved: "text-bg-primary", Paid: "text-bg-success" };

function defaultMonth(now = new Date()) {
  return { year: now.getFullYear(), month: now.getMonth() + 1 };
}

/** Bảng lương tháng: lập, nhập ngày công/thưởng/khấu trừ, duyệt và đánh dấu đã chi. */
export default function PayrollTab() {
  const [periods, setPeriods] = useState([]);
  const [period, setPeriod] = useState(null);
  const [form, setForm] = useState({ ...defaultMonth(), standardWorkDays: 26 });
  const [edits, setEdits] = useState({});
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null);

  const loadPeriods = useCallback(async () => {
    const data = await payrollService.getPeriods();
    setPeriods(Array.isArray(data) ? data : []);
    return data || [];
  }, []);

  const openPeriod = useCallback(async (periodId) => {
    setEdits({});
    setPeriod(await payrollService.getPeriod(periodId));
  }, []);

  useEffect(() => {
    const run = async () => {
      try {
        const data = await loadPeriods();
        if (data[0]) await openPeriod(data[0].payrollPeriodId);
      } catch (error) {
        setNotice({ type: "danger", message: getApiErrorMessage(error, "Không tải được bảng lương.") });
      } finally {
        setLoading(false);
      }
    };
    run();
  }, [loadPeriods, openPeriod]);

  const act = async (action, message) => {
    setBusy(true);
    setNotice(null);
    try {
      const result = await action();
      await loadPeriods();
      if (result?.payrollPeriodId) {
        setEdits({});
        setPeriod(result);
      }
      setNotice({ type: "success", message });
      return result;
    } catch (error) {
      setNotice({ type: "danger", message: getApiErrorMessage(error, "Không thực hiện được thao tác.") });
      return null;
    } finally {
      setBusy(false);
    }
  };

  const create = (event) => {
    event.preventDefault();
    act(() => payrollService.createPeriod({
      year: Number(form.year),
      month: Number(form.month),
      standardWorkDays: Number(form.standardWorkDays) || 26,
    }), `Đã lập bảng lương tháng ${form.month}/${form.year}.`);
  };

  const remove = async () => {
    if (!window.confirm(`Xóa bảng lương nháp tháng ${period.month}/${period.year}?`)) return;
    const ok = await act(() => payrollService.deletePeriod(period.payrollPeriodId), "Đã xóa bảng lương nháp.");
    if (ok) {
      const rest = await loadPeriods();
      if (rest[0]) await openPeriod(rest[0].payrollPeriodId);
      else setPeriod(null);
    }
  };

  const isDraft = period?.status === "Draft";
  const valueOf = (item, field) => edits[item.payrollItemId]?.[field] ?? item[field] ?? "";
  const change = (item, field, value) =>
    setEdits((current) => ({ ...current, [item.payrollItemId]: { ...current[item.payrollItemId], [field]: value } }));

  const saveItem = async (item) => {
    setBusy(true);
    setNotice(null);
    try {
      await payrollService.updateItem(period.payrollPeriodId, item.payrollItemId, {
        workDays: Number(valueOf(item, "workDays")) || 0,
        bonus: Number(valueOf(item, "bonus")) || 0,
        deduction: Number(valueOf(item, "deduction")) || 0,
        note: valueOf(item, "note") || null,
      });
      await openPeriod(period.payrollPeriodId);
      await loadPeriods();
      setNotice({ type: "success", message: `Đã cập nhật lương của ${item.fullName}.` });
    } catch (error) {
      setNotice({ type: "danger", message: getApiErrorMessage(error, "Không lưu được dòng lương.") });
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return <div className="text-center py-5"><div className="spinner-border text-primary" role="status" /></div>;
  }

  return (
    <div className="row g-4">
      <div className="col-lg-3">
        <form className="card border-0 shadow-sm mb-3" onSubmit={create}>
          <div className="card-body">
            <h2 className="h6 fw-bold">Lập bảng lương</h2>
            <div className="row g-2">
              <div className="col-6">
                <label className="form-label small" htmlFor="payroll-month">Tháng</label>
                <input id="payroll-month" type="number" min="1" max="12" className="form-control" required
                  value={form.month} onChange={(e) => setForm({ ...form, month: e.target.value })} />
              </div>
              <div className="col-6">
                <label className="form-label small" htmlFor="payroll-year">Năm</label>
                <input id="payroll-year" type="number" min="2000" max="2100" className="form-control" required
                  value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} />
              </div>
              <div className="col-12">
                <label className="form-label small" htmlFor="payroll-standard">Ngày công chuẩn</label>
                <input id="payroll-standard" type="number" min="1" max="31" step="0.5" className="form-control" required
                  value={form.standardWorkDays} onChange={(e) => setForm({ ...form, standardWorkDays: e.target.value })} />
              </div>
            </div>
            <button type="submit" className="btn btn-primary w-100 mt-3" disabled={busy}>Lập bảng lương</button>
          </div>
        </form>
        <div className="list-group" aria-label="Các bảng lương">
          {periods.length === 0 && <p className="text-secondary small">Chưa có bảng lương nào.</p>}
          {periods.map((p) => (
            <button key={p.payrollPeriodId} type="button"
              className={`list-group-item list-group-item-action ${period?.payrollPeriodId === p.payrollPeriodId ? "active" : ""}`}
              onClick={() => openPeriod(p.payrollPeriodId)}>
              <div className="d-flex justify-content-between">
                <strong>Tháng {p.month}/{p.year}</strong>
                <span className={`badge ${STATUS_CLASS[p.status] || "text-bg-secondary"}`}>{PAYROLL_STATUS_LABEL[p.status] || p.status}</span>
              </div>
              <small>{p.employeeCount} người · {formatMoney(p.totalNet)}</small>
            </button>
          ))}
        </div>
      </div>

      <div className="col-lg-9">
        {notice && <div className={`alert alert-${notice.type}`}>{notice.message}</div>}
        {!period ? (
          <p className="text-secondary">Lập bảng lương tháng để bắt đầu.</p>
        ) : (
          <section className="card border-0 shadow-sm">
            <div className="card-body">
              <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
                <div>
                  <h2 className="h5 fw-bold mb-1">
                    Bảng lương tháng {period.month}/{period.year}{" "}
                    <span className={`badge ${STATUS_CLASS[period.status] || "text-bg-secondary"}`}>{PAYROLL_STATUS_LABEL[period.status]}</span>
                  </h2>
                  <p className="small text-secondary mb-0">
                    Ngày công chuẩn {period.standardWorkDays} · Thực lĩnh = lương cơ bản × ngày công / ngày công chuẩn + phụ cấp + thưởng − khấu trừ
                  </p>
                </div>
                <div className="d-flex flex-wrap gap-2">
                  {isDraft && (
                    <>
                      <button type="button" className="btn btn-sm btn-outline-secondary" disabled={busy}
                        onClick={() => act(() => payrollService.syncStaff(period.payrollPeriodId), "Đã thêm nhân viên mới vào bảng lương.")}>
                        Thêm nhân viên mới
                      </button>
                      <button type="button" className="btn btn-sm btn-outline-danger" disabled={busy} onClick={remove}>Xóa</button>
                      <button type="button" className="btn btn-sm btn-primary" disabled={busy || Object.keys(edits).length > 0}
                        title={Object.keys(edits).length > 0 ? "Lưu các dòng đang sửa trước khi duyệt" : undefined}
                        onClick={() => act(() => payrollService.approve(period.payrollPeriodId), "Đã duyệt bảng lương.")}>
                        Duyệt
                      </button>
                    </>
                  )}
                  {period.status === "Approved" && (
                    <>
                      <button type="button" className="btn btn-sm btn-outline-secondary" disabled={busy}
                        onClick={() => act(() => payrollService.reopen(period.payrollPeriodId), "Đã mở lại bảng lương để chỉnh sửa.")}>
                        Mở lại
                      </button>
                      <button type="button" className="btn btn-sm btn-success" disabled={busy}
                        onClick={() => act(() => payrollService.markPaid(period.payrollPeriodId), "Đã ghi nhận chi lương.")}>
                        Đánh dấu đã chi
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="table-responsive">
                <table className="table table-sm align-middle">
                  <thead className="table-light">
                    <tr>
                      <th>Nhân viên</th><th className="text-end">Lương CB</th><th className="text-end">Phụ cấp</th>
                      <th style={{ width: 90 }}>Ngày công</th><th style={{ width: 130 }}>Thưởng</th><th style={{ width: 130 }}>Khấu trừ</th>
                      <th className="text-end">Thực lĩnh</th>{isDraft && <th />}
                    </tr>
                  </thead>
                  <tbody>
                    {period.items.map((item) => {
                      const dirty = edits[item.payrollItemId] !== undefined;
                      const preview = computePay({
                        baseSalary: item.baseSalary,
                        allowance: item.allowance,
                        workDays: valueOf(item, "workDays"),
                        standardWorkDays: period.standardWorkDays,
                        bonus: valueOf(item, "bonus"),
                        deduction: valueOf(item, "deduction"),
                      });
                      return (
                        <tr key={item.payrollItemId}>
                          <td><strong>{item.fullName}</strong><div className="small text-secondary">{item.roles.join(", ")}</div></td>
                          <td className="text-end">{formatMoney(item.baseSalary)}</td>
                          <td className="text-end">{formatMoney(item.allowance)}</td>
                          {isDraft ? (
                            <>
                              <td><input type="number" min="0" max="31" step="0.5" className="form-control form-control-sm"
                                aria-label={`Ngày công của ${item.fullName}`} value={valueOf(item, "workDays")}
                                onChange={(e) => change(item, "workDays", e.target.value)} /></td>
                              <td><input type="number" min="0" step="50000" className="form-control form-control-sm"
                                aria-label={`Thưởng của ${item.fullName}`} value={valueOf(item, "bonus")}
                                onChange={(e) => change(item, "bonus", e.target.value)} /></td>
                              <td><input type="number" min="0" step="50000" className="form-control form-control-sm"
                                aria-label={`Khấu trừ của ${item.fullName}`} value={valueOf(item, "deduction")}
                                onChange={(e) => change(item, "deduction", e.target.value)} /></td>
                            </>
                          ) : (
                            <>
                              <td>{item.workDays}</td>
                              <td>{formatMoney(item.bonus)}</td>
                              <td>{formatMoney(item.deduction)}</td>
                            </>
                          )}
                          <td className={`text-end fw-bold ${preview.net < 0 ? "text-danger" : ""}`}>{formatMoney(dirty ? preview.net : item.netPay)}</td>
                          {isDraft && (
                            <td className="text-end">
                              <button type="button" className="btn btn-sm btn-primary" disabled={!dirty || busy} onClick={() => saveItem(item)}>Lưu</button>
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="fw-bold">
                      <td colSpan="5">Tổng ({period.employeeCount} người)</td>
                      <td className="text-end">{formatMoney(period.totalDeduction)}</td>
                      <td className="text-end">{formatMoney(period.totalNet)}</td>
                      {isDraft && <td />}
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
