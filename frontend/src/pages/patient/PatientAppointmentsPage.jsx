import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import appointmentService from "../../services/appointmentService";

export default function PatientAppointmentsPage() {
    const navigate = useNavigate();

    const [appointments, setAppointments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [filter, setFilter] = useState("ALL");
    const [cancellingId, setCancellingId] = useState(null);

    useEffect(() => {
        loadAppointments();
    }, []);

    const loadAppointments = async () => {
        try {
            setLoading(true);
            setError("");

            const data =
                await appointmentService.getMyAppointments();

            setAppointments(
                Array.isArray(data) ? data : []
            );
        } catch (err) {
            console.error(
                "Load appointments error:",
                err
            );

            setError(
                err?.response?.data?.message ||
                err?.message ||
                "Không thể tải danh sách lịch khám."
            );
        } finally {
            setLoading(false);
        }
    };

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
        if (!date) return "";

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

    const formatTime = (time) => {
        if (!time) return "";

        return time.substring(0, 5);
    };

    const filteredAppointments =
        filter === "ALL"
            ? appointments
            : appointments.filter(
                  (item) =>
                      item.status === filter
              );

    const canCancel = (appointment) => {
        return (
            appointment.status === "Pending" ||
            appointment.status === "Confirmed"
        );
    };

    const handleCancel = async (appointment) => {
        const confirmed = window.confirm(
            `Bạn có chắc muốn hủy lịch khám ${appointment.appointmentCode}?`
        );

        if (!confirmed) {
            return;
        }

        try {
            setCancellingId(
                appointment.appointmentId
            );

            await appointmentService.cancel(
                appointment.appointmentId
            );

            await loadAppointments();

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
            setCancellingId(null);
        }
    };

    return (
        <div className="container py-4">

            {/* Header */}
            <div className="d-flex justify-content-between align-items-center mb-4">

                <div>
                    <h2 className="fw-bold mb-1">
                        Lịch khám của tôi
                    </h2>

                    <p className="text-muted mb-0">
                        Quản lý các lịch khám của bạn
                    </p>
                </div>

                <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() =>
                        navigate(
                            "/appointments/doctors"
                        )
                    }
                >
                    + Đặt lịch mới
                </button>

            </div>

            {/* Filter */}
            <div className="card border-0 shadow-sm mb-4">
                <div className="card-body">

                    <div className="d-flex flex-wrap gap-2">

                        {[
                            {
                                value: "ALL",
                                label: "Tất cả",
                            },
                            {
                                value: "Pending",
                                label: "Chờ xác nhận",
                            },
                            {
                                value: "Confirmed",
                                label: "Đã xác nhận",
                            },
                            {
                                value: "Completed",
                                label: "Đã hoàn thành",
                            },
                            {
                                value: "Cancelled",
                                label: "Đã hủy",
                            },
                        ].map((item) => (
                            <button
                                key={item.value}
                                type="button"
                                className={`btn ${
                                    filter ===
                                    item.value
                                        ? "btn-primary"
                                        : "btn-outline-primary"
                                }`}
                                onClick={() =>
                                    setFilter(
                                        item.value
                                    )
                                }
                            >
                                {item.label}
                            </button>
                        ))}

                    </div>

                </div>
            </div>

            {/* Error */}
            {error && (
                <div className="alert alert-danger">
                    <div className="d-flex justify-content-between align-items-center">

                        <span>{error}</span>

                        <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            onClick={
                                loadAppointments
                            }
                        >
                            Thử lại
                        </button>

                    </div>
                </div>
            )}

            {/* Loading */}
            {loading && (
                <div className="text-center py-5">

                    <div
                        className="spinner-border text-primary"
                        role="status"
                    />

                    <p className="text-muted mt-3">
                        Đang tải lịch khám...
                    </p>

                </div>
            )}

            {/* Empty */}
            {!loading &&
                !error &&
                filteredAppointments.length ===
                    0 && (
                    <div className="card border-0 shadow-sm">
                        <div className="card-body text-center py-5">

                            <div className="fs-1 mb-3">
                                📅
                            </div>

                            <h5 className="fw-bold">
                                Chưa có lịch khám
                            </h5>

                            <p className="text-muted">
                                Bạn chưa có lịch khám nào
                                thuộc bộ lọc hiện tại.
                            </p>

                            <button
                                type="button"
                                className="btn btn-primary"
                                onClick={() =>
                                    navigate(
                                        "/appointments/doctors"
                                    )
                                }
                            >
                                Tìm bác sĩ và đặt lịch
                            </button>

                        </div>
                    </div>
                )}

            {/* Appointment list */}
            {!loading &&
                !error &&
                filteredAppointments.length >
                    0 && (
                    <div className="row g-4">

                        {filteredAppointments.map(
                            (appointment) => (
                                <div
                                    className="col-12"
                                    key={
                                        appointment.appointmentId
                                    }
                                >
                                    <div className="card border-0 shadow-sm">

                                        <div className="card-body p-4">

                                            <div className="row align-items-center">

                                                {/* Date */}
                                                <div className="col-md-2 mb-3 mb-md-0">

                                                    <div className="text-center border rounded p-3">

                                                        <div className="text-primary fw-bold">
                                                            {appointment.appointmentDate
                                                                ? new Date(
                                                                      appointment.appointmentDate
                                                                  ).getDate()
                                                                : "--"}
                                                        </div>

                                                        <small className="text-muted">
                                                            {appointment.appointmentDate
                                                                ? new Date(
                                                                      appointment.appointmentDate
                                                                  ).toLocaleDateString(
                                                                      "vi-VN",
                                                                      {
                                                                          month: "short",
                                                                      }
                                                                  )
                                                                : ""}
                                                        </small>

                                                    </div>

                                                </div>

                                                {/* Information */}
                                                <div className="col-md-6 mb-3 mb-md-0">

                                                    <div className="d-flex justify-content-between align-items-start mb-2">

                                                        <h5 className="fw-bold mb-0">
                                                            {
                                                                appointment.doctorName
                                                            }
                                                        </h5>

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

                                                    <div className="text-muted mb-1">
                                                        🏥{" "}
                                                        {
                                                            appointment.departmentName
                                                        }
                                                    </div>

                                                    <div className="text-muted mb-1">
                                                        🩺{" "}
                                                        {
                                                            appointment.serviceName
                                                        }
                                                    </div>

                                                    <div className="text-muted">
                                                        📅{" "}
                                                        {formatDate(
                                                            appointment.appointmentDate
                                                        )}
                                                    </div>

                                                    <div className="text-muted">
                                                        🕐{" "}
                                                        {formatTime(
                                                            appointment.startTime
                                                        )}{" "}
                                                        -{" "}
                                                        {formatTime(
                                                            appointment.endTime
                                                        )}
                                                    </div>

                                                </div>

                                                {/* Actions */}
                                                <div className="col-md-4">

                                                    <div className="text-md-end">

                                                        <div className="small text-muted mb-2">
                                                            Mã lịch khám
                                                        </div>

                                                        <div className="fw-bold mb-3">
                                                            {
                                                                appointment.appointmentCode
                                                            }
                                                        </div>

                                                        <div className="d-flex justify-content-md-end gap-2 flex-wrap">

                                                            <button
                                                                type="button"
                                                                className="btn btn-outline-primary"
                                                                onClick={() =>
                                                                    navigate(
                                                                        `/appointments/${appointment.appointmentId}`
                                                                    )
                                                                }
                                                            >
                                                                Xem chi tiết
                                                            </button>

                                                            {canCancel(
                                                                appointment
                                                            ) && (
                                                                <button
                                                                    type="button"
                                                                    className="btn btn-outline-danger"
                                                                    disabled={
                                                                        cancellingId ===
                                                                        appointment.appointmentId
                                                                    }
                                                                    onClick={() =>
                                                                        handleCancel(
                                                                            appointment
                                                                        )
                                                                    }
                                                                >
                                                                    {cancellingId ===
                                                                    appointment.appointmentId ? (
                                                                        <>
                                                                            <span
                                                                                className="spinner-border spinner-border-sm me-1"
                                                                                role="status"
                                                                            />
                                                                            Đang hủy...
                                                                        </>
                                                                    ) : (
                                                                        "Hủy lịch"
                                                                    )}
                                                                </button>
                                                            )}

                                                        </div>

                                                    </div>

                                                </div>

                                            </div>

                                            {/* Reason */}
                                            {appointment.reason && (
                                                <div className="border-top mt-3 pt-3">

                                                    <small className="text-muted">
                                                        Lý do khám:
                                                    </small>

                                                    <span className="ms-2">
                                                        {
                                                            appointment.reason
                                                        }
                                                    </span>

                                                </div>
                                            )}

                                        </div>

                                    </div>
                                </div>
                            )
                        )}

                    </div>
                )}

        </div>
    );
}