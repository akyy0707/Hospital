import { useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle2, Copy, Loader2, RefreshCw } from "lucide-react";
import "./billing-payment.css";

const formatMoney = (value) =>
    new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 })
        .format(value || 0);

const POLL_INTERVAL_MS = 4000;

/**
 * Tạo QR chuyển khoản SePay ngay khi được mở (người dùng bấm "Chuyển khoản QR"),
 * rồi tự kiểm tra hóa đơn cho tới khi webhook ghi nhận đủ tiền.
 *
 * loadTransfer:    () => Promise<BankTransferResponse>
 * loadInvoice:     () => Promise<InvoiceResponse>   (dùng balanceDue để biết đã trả đủ)
 * onPaid:          (invoice) => void
 * autoConfirm:     webhook SePay đã cấu hình hay chưa
 * onManualConfirm: (transfer) => Promise  (chỉ thu ngân; xác nhận sau khi kiểm tra tài khoản)
 */
export default function BankTransferPanel({ loadTransfer, loadInvoice, onPaid, autoConfirm = true, onManualConfirm }) {
    const [transfer, setTransfer] = useState(null);
    const [generating, setGenerating] = useState(true);
    const [error, setError] = useState("");
    const [paid, setPaid] = useState(false);
    const [confirming, setConfirming] = useState(false);
    const [copied, setCopied] = useState("");
    const [version, setVersion] = useState(0);
    const onPaidRef = useRef(onPaid);

    useEffect(() => {
        onPaidRef.current = onPaid;
    }, [onPaid]);

    // Tạo (hoặc tạo lại) mã QR theo số tiền còn phải thu hiện tại.
    useEffect(() => {
        let active = true;
        loadTransfer()
            .then((data) => {
                if (active) setTransfer(data);
            })
            .catch((err) => {
                if (active) {
                    setTransfer(null);
                    setError(err?.response?.data?.message || err?.message || "Không tạo được mã QR chuyển khoản.");
                }
            })
            .finally(() => {
                if (active) setGenerating(false);
            });
        return () => {
            active = false;
        };
    }, [loadTransfer, version]);

    const regenerate = () => {
        setError("");
        setGenerating(true);
        setVersion((value) => value + 1);
    };

    const markPaid = useCallback((invoice) => {
        setPaid(true);
        onPaidRef.current?.(invoice);
    }, []);

    useEffect(() => {
        if (!transfer || paid || !autoConfirm) return undefined;

        const timer = setInterval(async () => {
            try {
                const invoice = await loadInvoice();
                if (invoice && invoice.balanceDue <= 0) markPaid(invoice);
            } catch {
                // Bỏ qua lỗi tạm thời, lần kiểm tra sau sẽ thử lại.
            }
        }, POLL_INTERVAL_MS);

        return () => clearInterval(timer);
    }, [transfer, paid, autoConfirm, loadInvoice, markPaid]);

    const confirmManually = async () => {
        if (!onManualConfirm || !transfer) return;
        if (!window.confirm(`Xác nhận đã nhận ${formatMoney(transfer.amount)} với nội dung ${transfer.transferContent}?`)) return;
        setConfirming(true);
        setError("");
        try {
            await onManualConfirm(transfer);
            markPaid(await loadInvoice());
        } catch (err) {
            setError(err?.response?.data?.message || err?.message || "Không xác nhận được thanh toán.");
        } finally {
            setConfirming(false);
        }
    };

    const copy = async (label, value) => {
        try {
            await navigator.clipboard.writeText(value);
            setCopied(label);
            setTimeout(() => setCopied(""), 1500);
        } catch {
            setCopied("");
        }
    };

    if (paid) {
        return (
            <div className="pay-transfer pay-transfer--paid" role="status">
                <CheckCircle2 size={40} aria-hidden="true" />
                <strong>Đã nhận chuyển khoản</strong>
                <span>Hóa đơn {transfer?.invoiceNumber} đã được thanh toán đủ.</span>
            </div>
        );
    }

    if (generating) {
        return (
            <div className="pay-transfer pay-transfer--loading" role="status">
                <Loader2 className="pay-spin" size={20} aria-hidden="true" /> Đang tạo mã QR thanh toán...
            </div>
        );
    }

    if (!transfer) {
        return (
            <div className="pay-transfer pay-transfer--error" role="alert">
                <span>{error}</span>
                <button type="button" className="pay-transfer__retry" onClick={regenerate}>
                    <RefreshCw size={14} aria-hidden="true" /> Thử lại
                </button>
            </div>
        );
    }

    return (
        <div className="pay-transfer">
            <img
                className="pay-transfer__qr"
                src={transfer.qrImageUrl}
                alt={`QR chuyển khoản ${formatMoney(transfer.amount)} cho hóa đơn ${transfer.invoiceNumber}`}
            />
            <div className="pay-transfer__side">
                <dl className="pay-transfer__info">
                    <dt>Số tiền</dt>
                    <dd className="pay-transfer__amount">{formatMoney(transfer.amount)}</dd>
                    <dt>Nội dung</dt>
                    <dd>
                        <code>{transfer.transferContent}</code>
                        <button type="button" onClick={() => copy("content", transfer.transferContent)} aria-label="Sao chép nội dung chuyển khoản">
                            <Copy size={14} aria-hidden="true" /> {copied === "content" ? "Đã chép" : "Chép"}
                        </button>
                    </dd>
                    <dt>Tài khoản</dt>
                    <dd>
                        {transfer.accountNumber} · {transfer.bankCode}
                        {transfer.accountName ? <small>{transfer.accountName}</small> : null}
                    </dd>
                </dl>
                <div className="pay-transfer__actions">
                    <button type="button" onClick={regenerate} disabled={confirming}>
                        <RefreshCw size={14} aria-hidden="true" /> Tạo lại mã QR
                    </button>
                    {onManualConfirm && (
                        <button type="button" className="is-primary" onClick={confirmManually} disabled={confirming}>
                            {confirming ? "Đang xác nhận..." : "Đã nhận tiền (xác nhận thủ công)"}
                        </button>
                    )}
                </div>
                {error && <p className="pay-transfer__error" role="alert">{error}</p>}
            </div>
            <p className="pay-transfer__wait">
                {autoConfirm ? (
                    <>
                        <Loader2 className="pay-spin" size={16} aria-hidden="true" />
                        Mở app ngân hàng quét mã, giữ nguyên nội dung chuyển khoản. Hệ thống tự xác nhận khi tiền về.
                    </>
                ) : (
                    "Chưa bật xác nhận tự động qua SePay. Sau khi chuyển khoản, thu ngân kiểm tra tài khoản và xác nhận thủ công."
                )}
            </p>
        </div>
    );
}
