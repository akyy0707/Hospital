import { useEffect, useState } from "react";
import { Html5QrcodeScanner } from "html5-qrcode";
import { Link } from "react-router-dom";
import appointmentService from "../../services/appointmentService";

export default function DoctorQrScannerPage() {
    const [result, setResult] = useState(null);
    const [error, setError] = useState("");
    const [scanVersion, setScanVersion] = useState(0);

    useEffect(() => {
        let isProcessing = false;
        const scanner = new Html5QrcodeScanner(
            "doctor-qr-reader",
            { fps: 10, qrbox: { width: 280, height: 280 } },
            false
        );

        scanner.render(
            async (decodedText) => {
                if (isProcessing) return;

                try {
                    isProcessing = true;
                    setError("");
                    await scanner.clear();
                    const data =
                        await appointmentService.resolveQr(decodedText);
                    setResult(data);
                } catch (err) {
                    isProcessing = false;
                    setError(
                        err?.response?.data?.message ||
                        err?.message ||
                        "Mã QR không hợp lệ hoặc không thuộc quyền của bạn."
                    );
                }
            },
            () => {}
        );

        return () => {
            scanner.clear().catch(() => {});
        };
    }, [scanVersion]);

    const resetScanner = () => {
        setResult(null);
        setError("");
        setScanVersion((value) => value + 1);
    };

    return (
        <div>
            <h1 className="h3 fw-bold mb-3">Quét QR lượt khám</h1>
            <p className="text-secondary">
                Chỉ mã QR của lượt khám được gán cho tài khoản bác sĩ này mới được tiếp nhận.
            </p>

            {error && (
                <div className="alert alert-danger d-flex justify-content-between align-items-center">
                    <span>{error}</span>
                    <button
                        type="button"
                        className="btn btn-outline-danger btn-sm"
                        onClick={resetScanner}
                    >
                        Quét lại
                    </button>
                </div>
            )}

            {result ? (
                <div className="card border-0 shadow-sm">
                    <div className="card-body p-4">
                        <h2 className="h5 fw-bold text-success">
                            Đã xác thực lượt khám
                        </h2>
                        <dl className="row mb-0">
                            <dt className="col-sm-4">Mã lịch khám</dt>
                            <dd className="col-sm-8">{result.appointmentCode}</dd>
                            <dt className="col-sm-4">Bệnh nhân</dt>
                            <dd className="col-sm-8">{result.patientName}</dd>
                            <dt className="col-sm-4">Khoa</dt>
                            <dd className="col-sm-8">{result.departmentName}</dd>
                            <dt className="col-sm-4">Encounter</dt>
                            <dd className="col-sm-8">#{result.encounterId}</dd>
                        </dl>
                        <Link
                            className="btn btn-primary mt-3 me-2"
                            to={`/doctor/encounters/${result.encounterId}`}
                        >
                            Mở hồ sơ lượt khám
                        </Link>
                        <button
                            type="button"
                            className="btn btn-outline-primary mt-3"
                            onClick={resetScanner}
                        >
                            Quét mã khác
                        </button>
                    </div>
                </div>
            ) : (
                <div className="card border-0 shadow-sm">
                    <div className="card-body">
                        <div id="doctor-qr-reader" />
                    </div>
                </div>
            )}
        </div>
    );
}
