import { useEffect, useState } from "react";
import { Html5QrcodeScanner } from "html5-qrcode";
import { Camera, Search, X } from "lucide-react";
import "./billing-payment.css";

/**
 * Thu ngân quét QR mã thanh toán của bệnh nhân bằng camera hoặc nhập tay.
 * onSubmit(code) nhận nội dung QR thô; backend tự bỏ tiền tố HEALHUB-PAY:.
 */
export default function PaymentCodeScanner({ onSubmit, busy }) {
    const [code, setCode] = useState("");
    const [scanning, setScanning] = useState(false);

    useEffect(() => {
        if (!scanning) return undefined;

        let handled = false;
        const scanner = new Html5QrcodeScanner(
            "cashier-payment-reader",
            { fps: 10, qrbox: { width: 240, height: 240 } },
            false,
        );
        scanner.render(
            (decodedText) => {
                if (handled) return;
                handled = true;
                scanner.clear().catch(() => {});
                setScanning(false);
                setCode(decodedText.replace(/^HEALHUB-PAY:/i, ""));
                onSubmit(decodedText);
            },
            () => {},
        );

        return () => {
            scanner.clear().catch(() => {});
        };
    }, [scanning, onSubmit]);

    const submit = (event) => {
        event.preventDefault();
        if (code.trim()) onSubmit(code.trim());
    };

    return (
        <div className="pay-scanner">
            <form className="pay-scanner__form" onSubmit={submit}>
                <label htmlFor="payment-code-input" className="visually-hidden">Mã thanh toán</label>
                <input
                    id="payment-code-input"
                    value={code}
                    onChange={(event) => setCode(event.target.value.toUpperCase())}
                    placeholder="Nhập mã thanh toán (10 ký tự)"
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
            {scanning && <div id="cashier-payment-reader" className="pay-scanner__reader" />}
        </div>
    );
}
