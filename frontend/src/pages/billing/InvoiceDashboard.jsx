import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CircleDollarSign,
  FilePlus2,
  LogOut,
  RefreshCw,
  RotateCcw,
  WalletCards,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import billingService from "../../services/billingService";
import "./InvoiceDashboard.css";

const formatMoney = (value) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(value || 0);

function getErrorMessage(error) {
  return error.response?.data?.message || error.message || "Đã xảy ra lỗi.";
}

function getRefundableAmount(payment) {
  const successfulPayments = payment.transactions
    .filter((transaction) => transaction.transactionType === "PAYMENT" && transaction.status === "SUCCEEDED")
    .reduce((sum, transaction) => sum + transaction.amount, 0);
  return Math.max(0, successfulPayments - payment.amountRefunded);
}

export default function InvoiceDashboard() {
  const navigate = useNavigate();
  const [invoices, setInvoices] = useState([]);
  const [encounters, setEncounters] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("CASH");
  const [paymentStatus, setPaymentStatus] = useState("SUCCEEDED");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [refundPaymentId, setRefundPaymentId] = useState(null);
  const [refundAmount, setRefundAmount] = useState("");
  const [refundReason, setRefundReason] = useState("");
  const [refundStatus, setRefundStatus] = useState("SUCCEEDED");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const paymentIdempotencyKey = useRef(null);
  const refundIdempotencyKey = useRef(null);

  const loadData = useCallback(async () => {
    setBusy(true);
    setError("");
    try {
      const [invoiceRows, encounterRows] = await Promise.all([
        billingService.getInvoices(),
        billingService.getBillableEncounters(),
      ]);
      setInvoices(invoiceRows);
      setEncounters(encounterRows);
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    // Initial data loading is an external synchronization, not derived state.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadData();
  }, [loadData]);

  const selectedInvoice = useMemo(
    () => invoices.find((invoice) => invoice.invoiceId === selectedId) || null,
    [invoices, selectedId],
  );
  const outstandingTotal = useMemo(
    () => invoices.reduce((sum, invoice) => sum + invoice.balanceDue, 0),
    [invoices],
  );
  const paidCount = useMemo(
    () => invoices.filter((invoice) => invoice.balanceDue === 0).length,
    [invoices],
  );

  function signOut() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.dispatchEvent(new Event("auth-changed"));
    navigate("/login", { replace: true });
  }

  async function createInvoice(encounterId) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const invoice = await billingService.createInvoice(encounterId);
      setSelectedId(invoice.invoiceId);
      setNotice(`Đã lập hóa đơn ${invoice.invoiceNumber}.`);
      await loadData();
    } catch (createError) {
      setError(getErrorMessage(createError));
    } finally {
      setBusy(false);
    }
  }

  async function submitPayment(event) {
    event.preventDefault();
    if (!selectedInvoice) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const updated = await billingService.addPayment(selectedInvoice.invoiceId, {
        amount: Number(paymentAmount),
        method: paymentMethod,
        status: paymentStatus,
        referenceNumber: referenceNumber.trim() || null,
        idempotencyKey: paymentIdempotencyKey.current ||= crypto.randomUUID(),
      });
      setSelectedId(updated.invoiceId);
      paymentIdempotencyKey.current = null;
      setPaymentAmount("");
      setReferenceNumber("");
      setNotice(paymentStatus === "SUCCEEDED"
        ? "Đã ghi nhận thanh toán thành công."
        : "Đã ghi nhận giao dịch thanh toán thất bại.");
      await loadData();
    } catch (paymentError) {
      setError(getErrorMessage(paymentError));
    } finally {
      setBusy(false);
    }
  }

  async function submitRefund(event) {
    event.preventDefault();
    if (!refundPaymentId) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const updated = await billingService.addRefund(refundPaymentId, {
        amount: Number(refundAmount),
        reason: refundReason.trim(),
        status: refundStatus,
        idempotencyKey: refundIdempotencyKey.current ||= crypto.randomUUID(),
      });
      setSelectedId(updated.invoiceId);
      refundIdempotencyKey.current = null;
      setRefundPaymentId(null);
      setRefundAmount("");
      setRefundReason("");
      setNotice(refundStatus === "SUCCEEDED"
        ? "Đã ghi nhận hoàn tiền thành công."
        : "Đã ghi nhận giao dịch hoàn tiền thất bại.");
      await loadData();
    } catch (refundError) {
      setError(getErrorMessage(refundError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="billing-page">
      <header className="billing-header">
        <div>
          <span className="billing-eyebrow">THU NGÂN</span>
          <h1>Hóa đơn & thanh toán</h1>
          <p>Lập hóa đơn từ dịch vụ khám và thuốc đã cấp phát; quản lý thu và hoàn tiền.</p>
        </div>
        <div className="billing-header__actions">
          <button type="button" className="billing-refresh" onClick={loadData} disabled={busy}>
            <RefreshCw size={17} /> Làm mới
          </button>
          <button type="button" className="billing-refresh" onClick={signOut}>
            <LogOut size={17} /> Đăng xuất
          </button>
        </div>
      </header>

      {error && <div className="billing-alert billing-alert--error" role="alert">{error}</div>}
      {notice && <div className="billing-alert billing-alert--success" role="status">{notice}</div>}

      <section className="billing-stats" aria-label="Thống kê hóa đơn">
        <article><span><WalletCards size={19} /></span><div><strong>{invoices.length}</strong><small>Tổng hóa đơn</small></div></article>
        <article><span><CircleDollarSign size={19} /></span><div><strong>{formatMoney(outstandingTotal)}</strong><small>Còn phải thu</small></div></article>
        <article><span><FilePlus2 size={19} /></span><div><strong>{paidCount}</strong><small>Đã thanh toán đủ</small></div></article>
      </section>

      <div className="billing-columns">
        <section className="billing-panel">
          <div className="billing-panel__heading">
            <div><h2>Chờ lập hóa đơn</h2><p>Encounter có khoản dịch vụ hoặc thuốc đã cấp phát.</p></div>
            <span className="billing-count">{encounters.length}</span>
          </div>
          {encounters.length === 0 ? (
            <p className="billing-empty">Không có Encounter chờ lập hóa đơn.</p>
          ) : encounters.map((encounter) => (
            <article className="billing-encounter" key={encounter.encounterId}>
              <div>
                <strong>{encounter.patientName}</strong>
                <span>Encounter #{encounter.encounterId} · {encounter.serviceName || "Có thuốc đã cấp phát"}</span>
                <small>{new Date(encounter.appointmentDate).toLocaleDateString("vi-VN")}</small>
              </div>
              <button type="button" onClick={() => createInvoice(encounter.encounterId)} disabled={busy}>
                Lập hóa đơn
              </button>
            </article>
          ))}
        </section>

        <section className="billing-panel">
          <div className="billing-panel__heading">
            <div><h2>Danh sách hóa đơn</h2><p>Chọn hóa đơn để xem chi tiết và thao tác.</p></div>
            <span className="billing-count">{invoices.length}</span>
          </div>
          {invoices.length === 0 ? (
            <p className="billing-empty">{busy ? "Đang tải hóa đơn..." : "Chưa có hóa đơn."}</p>
          ) : (
            <div className="billing-invoice-list">
              {invoices.map((invoice) => (
                <button
                  type="button"
                  className={`billing-invoice-row ${invoice.invoiceId === selectedId ? "is-selected" : ""}`}
                  key={invoice.invoiceId}
                  onClick={() => setSelectedId(invoice.invoiceId)}
                >
                  <span><strong>{invoice.invoiceNumber}</strong><small>{invoice.patientName} · #{invoice.encounterId}</small></span>
                  <span><strong>{formatMoney(invoice.totalAmount)}</strong><small>Còn nợ {formatMoney(invoice.balanceDue)}</small></span>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>

      {selectedInvoice && (
        <section className="billing-panel billing-detail">
          <div className="billing-panel__heading">
            <div><h2>{selectedInvoice.invoiceNumber}</h2><p>{selectedInvoice.patientName} · Encounter #{selectedInvoice.encounterId}</p></div>
            <span className={`billing-status billing-status--${selectedInvoice.status.toLowerCase()}`}>{selectedInvoice.status}</span>
          </div>

          <div className="table-responsive">
            <table className="table align-middle">
              <thead><tr><th>Khoản thu</th><th>Số lượng</th><th>Đơn giá</th><th className="text-end">Thành tiền</th></tr></thead>
              <tbody>
                {selectedInvoice.items.map((item) => (
                  <tr key={item.invoiceItemId}>
                    <td>{item.description}</td><td>{item.quantity}</td>
                    <td>{formatMoney(item.unitPrice)}</td><td className="text-end">{formatMoney(item.lineTotal)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot><tr><th colSpan="3">Tổng hóa đơn</th><th className="text-end">{formatMoney(selectedInvoice.totalAmount)}</th></tr></tfoot>
            </table>
          </div>

          <div className="billing-summary">
            <span>Đã thu: <strong>{formatMoney(selectedInvoice.amountPaid)}</strong></span>
            <span>Đã hoàn: <strong>{formatMoney(selectedInvoice.amountRefunded)}</strong></span>
            <span>Còn phải thu: <strong>{formatMoney(selectedInvoice.balanceDue)}</strong></span>
          </div>

          {selectedInvoice.balanceDue > 0 && (
            <form className="billing-form" onSubmit={submitPayment}>
              <h3>Ghi nhận thanh toán</h3>
              <label>Số tiền<input type="number" min="0.01" step="0.01" max={selectedInvoice.balanceDue} value={paymentAmount} onChange={(event) => { paymentIdempotencyKey.current = null; setPaymentAmount(event.target.value); }} required /></label>
              <label>Phương thức<select value={paymentMethod} onChange={(event) => { paymentIdempotencyKey.current = null; setPaymentMethod(event.target.value); }}><option value="CASH">Tiền mặt</option><option value="CARD">Thẻ</option><option value="BANK_TRANSFER">Chuyển khoản</option></select></label>
              <label>Trạng thái<select value={paymentStatus} onChange={(event) => { paymentIdempotencyKey.current = null; setPaymentStatus(event.target.value); }}><option value="SUCCEEDED">Thành công</option><option value="FAILED">Thất bại (kiểm thử)</option></select></label>
              <label>Mã tham chiếu<input value={referenceNumber} onChange={(event) => { paymentIdempotencyKey.current = null; setReferenceNumber(event.target.value); }} maxLength="100" /></label>
              <button type="submit" disabled={busy}>Xác nhận thu</button>
            </form>
          )}

          <h3 className="billing-history-title">Lịch sử thanh toán</h3>
          {selectedInvoice.payments.length === 0 ? <p className="billing-empty">Chưa có giao dịch.</p> : (
            <div className="billing-payment-list">
              {selectedInvoice.payments.map((payment) => (
                <article key={payment.paymentId}>
                  <div><strong>{formatMoney(payment.amount)} · {payment.status}</strong><span>{payment.method} · {new Date(payment.createdAt).toLocaleString("vi-VN")}</span></div>
                  <div className="billing-payment-actions">
                    <span>Đã hoàn {formatMoney(payment.amountRefunded)}</span>
                    {getRefundableAmount(payment) > 0 && (
                      <button type="button" onClick={() => { refundIdempotencyKey.current = null; setRefundPaymentId(payment.paymentId); setRefundAmount(""); setRefundReason(""); }}>
                        <RotateCcw size={15} /> Hoàn tiền
                      </button>
                    )}
                  </div>
                  {refundPaymentId === payment.paymentId && (
                    <form className="billing-form billing-form--refund" onSubmit={submitRefund}>
                      <label>Số tiền hoàn<input type="number" min="0.01" step="0.01" max={getRefundableAmount(payment)} value={refundAmount} onChange={(event) => { refundIdempotencyKey.current = null; setRefundAmount(event.target.value); }} required /></label>
                      <label>Lý do<input value={refundReason} onChange={(event) => { refundIdempotencyKey.current = null; setRefundReason(event.target.value); }} maxLength="500" required /></label>
                      <label>Trạng thái<select value={refundStatus} onChange={(event) => { refundIdempotencyKey.current = null; setRefundStatus(event.target.value); }}><option value="SUCCEEDED">Thành công</option><option value="FAILED">Thất bại (kiểm thử)</option></select></label>
                      <button type="submit" disabled={busy}>Xác nhận hoàn</button>
                      <button type="button" className="billing-cancel" onClick={() => { refundIdempotencyKey.current = null; setRefundPaymentId(null); }}>Hủy</button>
                    </form>
                  )}
                  {payment.transactions.map((transaction) => (
                    <small className="billing-refund-row" key={transaction.transactionId}>
                      {transaction.transactionType === "REFUND" ? "Hoàn tiền" : "Thu tiền"} · {formatMoney(transaction.amount)} · {transaction.status}
                      {transaction.reason ? ` · ${transaction.reason}` : ""}
                      {transaction.referenceNumber ? ` · Ref: ${transaction.referenceNumber}` : ""}
                      {transaction.failureMessage ? ` · ${transaction.failureMessage}` : ""}
                      {` · ${new Date(transaction.createdAt).toLocaleString("vi-VN")}`}
                    </small>
                  ))}
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </main>
  );
}
