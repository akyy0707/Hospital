import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Banknote,
  CircleDollarSign,
  FilePlus2,
  LogOut,
  QrCode,
  RefreshCw,
  RotateCcw,
  ScanLine,
  WalletCards,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import billingService from "../../services/billingService";
import PaymentCodeScanner from "../../components/billing/PaymentCodeScanner";
import BankTransferPanel from "../../components/billing/BankTransferPanel";
import "./InvoiceDashboard.css";
import AppSelect from "../../components/AppSelect";

const formatMoney = (value) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(value || 0);

const STATUS_LABEL = {
  Unpaid: "Chưa thanh toán",
  PartiallyPaid: "Thanh toán một phần",
  Paid: "Đã thanh toán",
  PartiallyRefunded: "Hoàn một phần",
  Refunded: "Đã hoàn tiền",
};

const METHOD_LABEL = {
  CASH: "Tiền mặt",
  BANK_TRANSFER: "Chuyển khoản",
  CARD: "Thẻ",
};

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
  const [lookup, setLookup] = useState(null);
  const [paymentConfig, setPaymentConfig] = useState({ bankTransferEnabled: false, autoConfirmEnabled: false });
  const [payMethod, setPayMethod] = useState("CASH");
  const [cashAmount, setCashAmount] = useState("");
  const [cashReceived, setCashReceived] = useState("");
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
    const run = async () => {
      await loadData();
    };
    run();
  }, [loadData]);

  useEffect(() => {
    let active = true;
    billingService.getPaymentConfig()
      .then((config) => {
        if (active) setPaymentConfig(config);
      })
      .catch(() => {
        // Không lấy được cấu hình: giữ mặc định (tắt QR).
      });
    return () => {
      active = false;
    };
  }, []);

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

  function selectInvoice(invoiceId) {
    setSelectedId(invoiceId);
    setPayMethod("CASH");
    setCashAmount("");
    setCashReceived("");
    paymentIdempotencyKey.current = null;
  }

  // ---------- Quét mã thanh toán ----------
  const handleLookup = useCallback(async (code) => {
    setBusy(true);
    setError("");
    setNotice("");
    setLookup(null);
    try {
      const result = await billingService.lookupPaymentCode(code);
      setLookup(result);
      if (result.invoice) {
        await loadData();
        selectInvoice(result.invoice.invoiceId);
      }
    } catch (lookupError) {
      setError(getErrorMessage(lookupError));
    } finally {
      setBusy(false);
    }
  }, [loadData]);

  async function createInvoice(encounterId) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const invoice = await billingService.createInvoice(encounterId);
      setNotice(`Đã lập hóa đơn ${invoice.invoiceNumber}.`);
      setLookup((current) => (current?.encounterId === encounterId
        ? { ...current, invoice, canCreateInvoice: false }
        : current));
      await loadData();
      selectInvoice(invoice.invoiceId);
    } catch (createError) {
      setError(getErrorMessage(createError));
    } finally {
      setBusy(false);
    }
  }

  // ---------- Thu tiền mặt ----------
  const balanceDue = selectedInvoice?.balanceDue ?? 0;
  const amountToCollect = cashAmount === "" ? balanceDue : Number(cashAmount);
  const received = cashReceived === "" ? null : Number(cashReceived);
  const change = received == null ? null : received - amountToCollect;

  async function submitCash(event) {
    event.preventDefault();
    if (!selectedInvoice) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await billingService.addPayment(selectedInvoice.invoiceId, {
        amount: amountToCollect,
        method: "CASH",
        status: "SUCCEEDED",
        referenceNumber: null,
        idempotencyKey: paymentIdempotencyKey.current ||= crypto.randomUUID(),
      });
      paymentIdempotencyKey.current = null;
      setCashAmount("");
      setCashReceived("");
      setNotice(change > 0
        ? `Đã thu tiền mặt ${formatMoney(amountToCollect)}. Tiền thối: ${formatMoney(change)}.`
        : `Đã thu tiền mặt ${formatMoney(amountToCollect)}.`);
      await loadData();
    } catch (paymentError) {
      setError(getErrorMessage(paymentError));
    } finally {
      setBusy(false);
    }
  }

  // ---------- Chuyển khoản QR ----------
  const selectedInvoiceId = selectedInvoice?.invoiceId;
  const loadTransfer = useCallback(
    () => billingService.getBankTransfer(selectedInvoiceId),
    [selectedInvoiceId],
  );
  const loadSelectedInvoice = useCallback(
    () => billingService.getInvoice(selectedInvoiceId),
    [selectedInvoiceId],
  );
  // Webhook chưa cấu hình hoặc gặp sự cố: thu ngân xác nhận sau khi kiểm tra tài khoản ngân hàng.
  const confirmTransferManually = useCallback(async (transfer) => {
    await billingService.addPayment(selectedInvoiceId, {
      amount: transfer.amount,
      method: "BANK_TRANSFER",
      status: "SUCCEEDED",
      referenceNumber: transfer.transferContent,
      idempotencyKey: `manual-transfer-${selectedInvoiceId}-${transfer.amount}-${crypto.randomUUID()}`,
    });
  }, [selectedInvoiceId]);

  const handleTransferPaid = useCallback(async (invoice) => {
    setNotice(`Đã nhận chuyển khoản cho hóa đơn ${invoice.invoiceNumber}.`);
    await loadData();
  }, [loadData]);

  // ---------- Hoàn tiền ----------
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
          <p>Quét mã thanh toán của bệnh nhân, thu tiền mặt hoặc chuyển khoản QR.</p>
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

      <section className="billing-panel billing-scan" aria-labelledby="billing-scan-title">
        <div className="billing-panel__heading">
          <div>
            <h2 id="billing-scan-title"><ScanLine size={18} aria-hidden="true" /> Quét mã thanh toán</h2>
            <p>Bệnh nhân mở mục Hóa đơn trong ứng dụng và đưa mã QR thanh toán cho thu ngân.</p>
          </div>
        </div>
        <PaymentCodeScanner onSubmit={handleLookup} busy={busy} />
        {lookup && !lookup.invoice && (
          <div className={`pay-lookup ${lookup.canCreateInvoice ? "" : "pay-lookup--blocked"}`}>
            <div>
              <strong>{lookup.patientName}</strong>
              <small>
                Lịch {lookup.appointmentCode} · {new Date(lookup.appointmentDate).toLocaleDateString("vi-VN")}
              </small>
              {lookup.blockingReason && <p>{lookup.blockingReason}</p>}
            </div>
            {lookup.canCreateInvoice && (
              <button type="button" onClick={() => createInvoice(lookup.encounterId)} disabled={busy}>
                Lập hóa đơn
              </button>
            )}
          </div>
        )}
      </section>

      <section className="billing-stats" aria-label="Thống kê hóa đơn">
        <article><span><WalletCards size={19} /></span><div><strong>{invoices.length}</strong><small>Tổng hóa đơn</small></div></article>
        <article><span><CircleDollarSign size={19} /></span><div><strong>{formatMoney(outstandingTotal)}</strong><small>Còn phải thu</small></div></article>
        <article><span><FilePlus2 size={19} /></span><div><strong>{paidCount}</strong><small>Đã thanh toán đủ</small></div></article>
      </section>

      {selectedInvoice && (
        <section className="billing-panel billing-detail" aria-labelledby="billing-detail-title">
          <div className="billing-panel__heading">
            <div>
              <h2 id="billing-detail-title">{selectedInvoice.invoiceNumber}</h2>
              <p>{selectedInvoice.patientName} · Lượt khám #{selectedInvoice.encounterId}</p>
            </div>
            <span className={`billing-status billing-status--${selectedInvoice.status.toLowerCase()}`}>
              {STATUS_LABEL[selectedInvoice.status] || selectedInvoice.status}
            </span>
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
            <div className="billing-pay">
              <h3>Bệnh nhân chọn hình thức thanh toán</h3>
              <div className="pay-methods" role="radiogroup" aria-label="Hình thức thanh toán">
                <button
                  type="button"
                  role="radio"
                  aria-checked={payMethod === "CASH"}
                  className={`pay-method ${payMethod === "CASH" ? "is-active" : ""}`}
                  onClick={() => setPayMethod("CASH")}
                >
                  <span><Banknote size={20} aria-hidden="true" /></span>
                  <span><strong>Tiền mặt</strong><small>Thu tại quầy, tính tiền thối</small></span>
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={payMethod === "TRANSFER"}
                  className={`pay-method ${payMethod === "TRANSFER" ? "is-active" : ""}`}
                  onClick={() => setPayMethod("TRANSFER")}
                  disabled={!paymentConfig.bankTransferEnabled}
                  title={paymentConfig.bankTransferEnabled ? undefined : "Chưa cấu hình tài khoản nhận chuyển khoản (Sepay__* trong backend/.env)"}
                >
                  <span><QrCode size={20} aria-hidden="true" /></span>
                  <span>
                    <strong>Chuyển khoản QR</strong>
                    <small>
                      {!paymentConfig.bankTransferEnabled
                        ? "Chưa cấu hình tài khoản nhận tiền"
                        : paymentConfig.autoConfirmEnabled
                          ? "Bấm để tạo mã QR, SePay tự xác nhận"
                          : "Bấm để tạo mã QR, xác nhận thủ công"}
                    </small>
                  </span>
                </button>
              </div>

              {payMethod === "CASH" ? (
                <form className="pay-cash" onSubmit={submitCash}>
                  <label>
                    Số tiền thu
                    <input
                      type="number"
                      min="1"
                      step="1"
                      max={balanceDue}
                      value={cashAmount}
                      placeholder={String(balanceDue)}
                      onChange={(event) => { paymentIdempotencyKey.current = null; setCashAmount(event.target.value); }}
                    />
                  </label>
                  <label>
                    Khách đưa
                    <input
                      type="number"
                      min="0"
                      step="1000"
                      value={cashReceived}
                      onChange={(event) => setCashReceived(event.target.value)}
                    />
                  </label>
                  {change != null && (
                    <div className={`pay-cash__change ${change < 0 ? "is-short" : ""}`}>
                      {change < 0 ? `Còn thiếu ${formatMoney(-change)}` : `Tiền thối ${formatMoney(change)}`}
                    </div>
                  )}
                  <button
                    type="submit"
                    disabled={busy || amountToCollect <= 0 || amountToCollect > balanceDue || (change != null && change < 0)}
                  >
                    Xác nhận đã thu {formatMoney(amountToCollect)}
                  </button>
                </form>
              ) : (
                <BankTransferPanel
                  key={selectedInvoice.invoiceId}
                  loadTransfer={loadTransfer}
                  loadInvoice={loadSelectedInvoice}
                  onPaid={handleTransferPaid}
                  autoConfirm={paymentConfig.autoConfirmEnabled}
                  onManualConfirm={confirmTransferManually}
                />
              )}
            </div>
          )}

          <h3 className="billing-history-title">Lịch sử thanh toán</h3>
          {selectedInvoice.payments.length === 0 ? <p className="billing-empty">Chưa có giao dịch.</p> : (
            <div className="billing-payment-list">
              {selectedInvoice.payments.map((payment) => (
                <article key={payment.paymentId}>
                  <div>
                    <strong>{formatMoney(payment.amount)} · {payment.status}</strong>
                    <span>{METHOD_LABEL[payment.method] || payment.method} · {new Date(payment.createdAt).toLocaleString("vi-VN")}</span>
                  </div>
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
                      <label>Trạng thái<AppSelect value={refundStatus} onChange={(event) => { refundIdempotencyKey.current = null; setRefundStatus(event.target.value); }}><option value="SUCCEEDED">Thành công</option><option value="FAILED">Thất bại (kiểm thử)</option></AppSelect></label>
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

      <div className="billing-columns">
        <section className="billing-panel">
          <div className="billing-panel__heading">
<div><h2>Chờ lập hóa đơn</h2><p>Lượt khám đã kết thúc. Hóa đơn gồm phí dịch vụ và thuốc theo đơn (nếu có).</p></div>
            <span className="billing-count">{encounters.length}</span>
          </div>
          {encounters.length === 0 ? (
            <p className="billing-empty">Không có lượt khám chờ lập hóa đơn.</p>
          ) : encounters.map((encounter) => (
            <article className="billing-encounter" key={encounter.encounterId}>
              <div>
                <strong>{encounter.patientName}</strong>
<span>Lượt khám #{encounter.encounterId} · {encounter.serviceName || "Có đơn thuốc"}</span>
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
            <div><h2>Danh sách hóa đơn</h2><p>Chọn hóa đơn để xem chi tiết và thu tiền.</p></div>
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
                  onClick={() => selectInvoice(invoice.invoiceId)}
                >
                  <span><strong>{invoice.invoiceNumber}</strong><small>{invoice.patientName} · #{invoice.encounterId}</small></span>
                  <span><strong>{formatMoney(invoice.totalAmount)}</strong><small>Còn nợ {formatMoney(invoice.balanceDue)}</small></span>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
