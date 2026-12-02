import { useEffect, useState, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import appointmentService from "../../services/appointmentService";
import "../../styles/patient-portal.css";

export default function AppointmentDetailPage() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [appointment, setAppointment] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [cancelling, setCancelling] = useState(false);
    const [qrData, setQrData] = useState(null);
    const [qrLoading, setQrLoading] = useState(false);
    const [qrError, setQrError] = useState("");


    const appointmentId = appointment?.appointmentId;
    const isCancelled = appointment?.status === "Cancelled";

    useEffect(() => {
        if (isCancelled) return;
        if (!appointmentId) return;

        let cancelled = false;
        const issueQr = async () => {
            try {
                setQrLoading(true);
                setQrError("");
                const data = await appointmentService.issueQr(
                    appointmentId
                );
                if (!cancelled) setQrData(data);
            } catch (err) {
                if (!cancelled) {
                    setQrError(
                        err?.response?.data?.message ||
                        err?.message ||
                        "Không thể tạo mã QR lượt khám."
                    );
                }
            } finally {
                if (!cancelled) setQrLoading(false);
            }
        };

        issueQr();
        return () => {
            cancelled = true;
        };
    }, [appointmentId, isCancelled]);

    const loadAppointment = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const data =
                await appointmentService.getById(id);

            setAppointment(data);
        } catch (err) {
            console.error(
                "Load appointment detail error:",
                err
            );

            setError(
                err?.response?.data?.message ||
                err?.message ||
                "Không thể tải thông tin lịch khám."
            );
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        const run = async () => {
            await loadAppointment();
        };
        run();
    }, [loadAppointment]);

    const getStatusText = (status) => {
        switch (status) {
            case "Pending":
                return "Chờ xác nhận";

            case "Confirmed":
                return "Đã xác nhận";

            case "Completed":
                return "Đã hoàn thành";

            case "Cancelled":
                return "Đã hủy";

            case "NoShow":
                return "Không đến";

            default:
                return status || "Không xác định";
        }
    };

    const getStatusClass = (status) => {
        switch (status) {
            case "Pending":
                return "bg-warning text-dark";

            case "Confirmed":
                return "bg-success";

            case "Completed":
                return "bg-primary";

            case "Cancelled":
                return "bg-secondary";

            case "NoShow":
                return "bg-danger";

            default:
                return "bg-light text-dark";
        }
    };

    const formatDate = (date) => {
        if (!date) return "--";

        return new Date(date).toLocaleDateString(
            "vi-VN",
            {
                weekday: "long",
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
            }
        );
    };

    const formatCreatedAt = (date) => {
        if (!date) return "--";

        return new Date(date).toLocaleString(
            "vi-VN"
        );
    };

    const formatTime = (time) => {
        if (!time) return "--";

        return time.substring(0, 5);
    };

    const canCancel = () => {
        if (!appointment) return false;

        return (
            appointment.status === "Pending" ||
            appointment.status === "Confirmed"
        );
    };

    const handleCancel = async () => {
        if (!appointment) return;

        const confirmed = window.confirm(
            `Bạn có chắc muốn hủy lịch khám ${appointment.appointmentCode}?`
        );

        if (!confirmed) {
            return;
        }

        try {
            setCancelling(true);

            await appointmentService.cancel(
                appointment.appointmentId
            );

            await loadAppointment();

            alert("Hủy lịch khám thành công.");
        } catch (err) {
            console.error(
                "Cancel appointment error:",
                err
            );

            alert(
                err?.response?.data?.message ||
                err?.message ||
                "Không thể hủy lịch khám."
            );
        } finally {
            setCancelling(false);
        }
    };

    if (loading) {
        return (
            <div className="container py-5 appointment-page appointment-detail-page">
                <div className="text-center">

                    <div
                        className="spinner-border text-primary"
                        role="status"
                    />

                    <p className="text-muted mt-3">
                        Đang tải thông tin lịch khám...
                    </p>

                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="container py-5 appointment-page appointment-detail-page">

                <div className="alert alert-danger">
                    <div className="d-flex justify-content-between align-items-center">

                        <span>{error}</span>

                        <button
                            type="button"
                            className="btn btn-outline-danger btn-sm"
                            onClick={loadAppointment}
                        >
                            Thử lại
                        </button>

                    </div>
                </div>

                <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() =>
                        navigate(
                            "/patient/appointments"
                        )
                    }
                >
                    ← Quay lại lịch khám
                </button>

            </div>
        );
    }

    if (!appointment) {
        return (
            <div className="container py-5">

                <div className="card border-0 shadow-sm">
                    <div className="card-body text-center py-5">

                        <h5>
                            Không tìm thấy lịch khám
                        </h5>

                        <button
                            type="button"
                            className="btn btn-primary mt-3"
                            onClick={() =>
                                navigate(
                                    "/patient/appointments"
                                )
                            }
                        >
                            Quay lại lịch khám
                        </button>

                    </div>
                </div>

            </div>
        );
    }

    return (
        <div className="container py-4 appointment-page appointment-detail-page">

            {/* Back */}
            <button
                type="button"
                className="btn btn-link text-decoration-none px-0 mb-3"
                onClick={() =>
                    navigate(
                        "/patient/appointments"
                    )
                }
            >
                ← Quay lại lịch khám
            </button>

            {/* Header */}
            <div className="card border-0 shadow-sm mb-4">
                <div className="card-body p-4">

                    <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">

                        <div>
                            <div className="text-muted small mb-1">
                                Mã lịch khám
                            </div>

                            <h3 className="fw-bold mb-2">
                                {appointment.appointmentCode}
                            </h3>

                            <span
                                className={`badge ${getStatusClass(
                                    appointment.status
                                )}`}
                            >
                                {getStatusText(
                                    appointment.status
                                )}
                            </span>
                        </div>

                        {canCancel() && (
                            <button
                                type="button"
                                className="btn btn-outline-danger"
                                disabled={cancelling}
                                onClick={handleCancel}
                            >
                                {cancelling ? (
                                    <>
                                        <span
                                            className="spinner-border spinner-border-sm me-2"
                                            role="status"
                                        />
                                        Đang hủy...
                                    </>
                                ) : (
                                    "Hủy lịch khám"
                                )}
                            </button>
                        )}

                    </div>

                </div>
            </div>

            <div className="row g-4">

                {/* Appointment information */}
                <div className="col-lg-8">

                    <div className="card border-0 shadow-sm mb-4">

                        <div className="card-body p-4">

                            <h5 className="fw-bold mb-4">
                                Thông tin lịch khám
                            </h5>

                            <div className="row g-4">

                                <div className="col-md-6">
                                    <div className="text-muted small mb-1">
                                        Ngày khám
                                    </div>

                                    <div className="fw-semibold">
                                        {formatDate(
                                            appointment.appointmentDate
                                        )}
                                    </div>
                                </div>

                                <div className="col-md-6">
                                    <div className="text-muted small mb-1">
                                        Giờ khám
                                    </div>

                                    <div className="fw-semibold">
                                        {formatTime(
                                            appointment.startTime
                                        )}{" "}
                                        -{" "}
                                        {formatTime(
                                            appointment.endTime
                                        )}
                                    </div>
                                </div>

                                <div className="col-md-6">
                                    <div className="text-muted small mb-1">
                                        Bác sĩ
                                    </div>

                                    <div className="fw-semibold">
                                        {
                                            appointment.doctorName
                                        }
                                    </div>
                                </div>

                                <div className="col-md-6">
                                    <div className="text-muted small mb-1">
                                        Chuyên khoa
                                    </div>

                                    <div className="fw-semibold">
                                        {
                                            appointment.departmentName
                                        }
                                    </div>
                                </div>

                                <div className="col-md-6">
                                    <div className="text-muted small mb-1">
                                        Dịch vụ
                                    </div>

                                    <div className="fw-semibold">
                                        {
                                            appointment.serviceName ||
                                            "Khám theo bác sĩ"
                                        }
                                    </div>
                                </div>

                                <div className="col-md-6">
                                    <div className="text-muted small mb-1">
                                        Mã khung giờ
                                    </div>

                                    <div className="fw-semibold">
                                        #{appointment.slotId}
                                    </div>
                                </div>

                            </div>

                        </div>

                    </div>

                    {/* Patient */}
                    <div className="card border-0 shadow-sm mb-4">

                        <div className="card-body p-4">

                            <h5 className="fw-bold mb-4">
                                Thông tin bệnh nhân
                            </h5>

                            <div>
                                <div className="text-muted small mb-1">
                                    Họ và tên
                                </div>

                                <div className="fw-semibold">
                                    {appointment.patientName}
                                </div>
                            </div>

                        </div>

                    </div>

                    {/* Reason / Note */}
                    <div className="card border-0 shadow-sm">

                        <div className="card-body p-4">

                            <h5 className="fw-bold mb-4">
                                Nội dung đăng ký
                            </h5>

                            <div className="mb-4">

                                <div className="text-muted small mb-1">
                                    Lý do khám
                                </div>

                                <div>
                                    {appointment.reason ||
                                        "Không có thông tin."}
                                </div>

                            </div>

                            <div>

                                <div className="text-muted small mb-1">
                                    Ghi chú
                                </div>

                                <div>
                                    {appointment.note ||
                                        "Không có ghi chú."}
                                </div>

                            </div>

                        </div>

                    </div>

                </div>

                {/* Right sidebar */}
                <div className="col-lg-4">

                    <div className="card border-0 shadow-sm mb-4">
                        <div className="card-body p-4 text-center">
                            <h5 className="fw-bold mb-2">Mã QR lượt khám</h5>
                            <p className="small text-muted">
                                Chỉ bác sĩ được gán lịch mới có thể quét mã này.
                            </p>

                            {qrLoading && (
                                <div className="text-muted py-4">
                                    Đang tạo mã QR...
                                </div>
                            )}

                            {qrError && (
                                <div className="alert alert-danger small">
                                    {qrError}
                                </div>
                            )}

                            {qrData?.qrToken && (
                                <>
                                    <div className="d-inline-block p-3 bg-white border rounded">
                                        <QRCodeSVG
                                            value={qrData.qrToken}
                                            size={210}
                                            level="M"
                                            includeMargin
                                        />
                                    </div>
                                    <div className="mt-3 small text-muted">
                                        Hết hạn:{" "}
                                        {new Date(
                                            qrData.expiresAt
                                        ).toLocaleString("vi-VN")}
                                    </div>
                                </>
                            )}
                        </div>
                    </div>

                    <div className="card border-0 shadow-sm mb-4">

                        <div className="card-body p-4">

                            <h5 className="fw-bold mb-4">
                                Trạng thái lịch khám
                            </h5>

                            <div className="d-flex align-items-start mb-3">

                                <div
                                    className="rounded-circle bg-success text-white d-flex align-items-center justify-content-center me-3"
                                    style={{
                                        width: 32,
                                        height: 32,
                                    }}
                                >
                                    ✓
                                </div>

                                <div>
                                    <div className="fw-semibold">
                                        Đã tạo lịch
                                    </div>

                                    <div className="small text-muted">
                                        {formatCreatedAt(
                                            appointment.createdAt
                                        )}
                                    </div>
                                </div>

                            </div>

                            <div className="border-start ms-3 ps-4">

                                <span
                                    className={`badge ${getStatusClass(
                                        appointment.status
                                    )}`}
                                >
                                    {getStatusText(
                                        appointment.status
                                    )}
                                </span>

                            </div>

                            {appointment.cancelledAt && (
                                <div className="mt-3 pt-3 border-top">

                                    <div className="text-muted small">
                                        Thời gian hủy
                                    </div>

                                    <div className="fw-semibold">
                                        {formatCreatedAt(
                                            appointment.cancelledAt
                                        )}
                                    </div>

                                </div>
                            )}

                        </div>

                    </div>

                    {/* Actions */}
                    <div className="card border-0 shadow-sm">

                        <div className="card-body p-4">

                            <h5 className="fw-bold mb-3">
                                Thao tác
                            </h5>

                            <button
                                type="button"
                                className="btn btn-primary w-100 mb-2"
                                onClick={() =>
                                    navigate(
                                        "/patient/appointments"
                                    )
                                }
                            >
                                Xem tất cả lịch khám
                            </button>

                            <button
                                type="button"
                                className="btn btn-outline-primary w-100"
                                onClick={() =>
                                    navigate(
                                        "/appointments/doctors"
                                    )
                                }
                            >
                                + Đặt lịch mới
                            </button>

                        </div>

                    </div>

                </div>

            </div>

        </div>
    );
}