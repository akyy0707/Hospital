import { useEffect, useState } from "react";
import { Html5QrcodeScanner } from "html5-qrcode";
import { Camera, Search, X } from "lucide-react";
import "./billing-payment.css";

/**
 * Quét QR mã của bệnh nhân bằng camera hoặc nhập tay.
 * Dùng cho thu ngân (mã thanh toán, HEALHUB-PAY:) và nhà thuốc (mã nhận thuốc, HEALHUB-RX:).
 * onSubmit(code) nhận nội dung QR thô; backend tự bỏ tiền tố.
 */
export default function PaymentCodeScanner({
  onSubmit,
  busy,
  readerId = "cashier-payment-reader",
  label = "Mã thanh toán",
  placeholder = "Nhập mã thanh toán (10 ký tự)",
}) {
    const [code, setCode] = useState("");
    const [scanning, setScanning] = useState(false);
    const inputId = `${readerId}-input`;

    useEffect(() => {
        if (!scanning) return undefined;
        let handled = false;
        const scanner = new Html5QrcodeScanner(
            readerId,
            { fps: 10, qrbox: { width: 240, height: 240 } },
            false,
        );
        scanner.render(
            (decodedText) => {
                if (handled) return;
                handled = true;
                scanner.clear().catch(() => {});
                setScanning(false);
                setCode(decodedText.replace(/^HEALHUB-(PAY|RX):/i, ""));
                onSubmit(decodedText);
            },
            () => {},
        );
        return () => {
            scanner.clear().catch(() => {});
        };
    }, [scanning, onSubmit, readerId]);

    const submit = (event) => {
        event.preventDefault();
        if (code.trim()) onSubmit(code.trim());
    };

    return (
        <div className="pay-scanner">
            <form className="pay-scanner__form" onSubmit={submit}>
                <label htmlFor={inputId} className="visually-hidden">{label}</label>
                <input
                    id={inputId}
                    value={code}
                    onChange={(event) => setCode(event.target.value.toUpperCase())}
                    placeholder={placeholder}
                    maxLength={40}
                    autoComplete="off"
                />
                <button type="submit" disabled={busy || !code.trim()}>
                    <Search size={16} aria-hidden="true" /> Tra cứu
                </button>
                <button
                    type="button"
                    className="pay-scanner__camera"
                    onClick={() => setScanning((value) => !value)}
                    aria-pressed={scanning}
                >
                    {scanning ? <X size={16} aria-hidden="true" /> : <Camera size={16} aria-hidden="true" />}
                    {scanning ? "Tắt camera" : "Quét QR"}
                </button>
            </form>
            {scanning && <div id={readerId} className="pay-scanner__reader" />}
        </div>
    );
}
