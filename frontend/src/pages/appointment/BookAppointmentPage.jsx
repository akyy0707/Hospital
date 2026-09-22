import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import appointmentService from "../../services/appointmentService";
import serviceService from "../../services/serviceService";

export default function BookAppointmentPage() {
    const location = useLocation();
    const navigate = useNavigate();

    const doctor = location.state?.doctor;

    const [services, setServices] = useState([]);
    const [selectedService, setSelectedService] = useState(null);

    const [selectedDate, setSelectedDate] = useState("");
    const [slots, setSlots] = useState([]);
    const [selectedSlot, setSelectedSlot] = useState(null);

    const [reason, setReason] = useState("");
    const [note, setNote] = useState("");

    const [loadingServices, setLoadingServices] = useState(true);
    const [loadingSlots, setLoadingSlots] = useState(false);
    const [booking, setBooking] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    /*
     * Không có doctor
     */
    if (!doctor) {
        return (
            <div className="container py-5">
                <div className="card border-0 shadow-sm">
                    <div className="card-body text-center py-5">
                        <div className="fs-1 mb-3">
                            👨‍⚕️
                        </div>

                        <h4 className="fw-bold">
                            Chưa chọn bác sĩ
                        </h4>

                        <p className="text-muted">
                            Vui lòng chọn bác sĩ trước khi đặt lịch.
                        </p>

                        <button
                            type="button"
                            className="btn btn-primary"
                            onClick={() =>
                                navigate("/appointments/doctors")
                            }
                        >
                            Tìm bác sĩ
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    /*
     * Load dịch vụ thuộc khoa của bác sĩ
     */
    useEffect(() => {
        loadServices();
    }, [doctor.departmentId]);

    const loadServices = async () => {
        try {
            setLoadingServices(true);
            setError("");

            const data =
                await serviceService.getByDepartment(
                    doctor.departmentId
                );

            setServices(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error(
                "Load services error:",
                err
            );

            setError(
                err?.response?.data?.message ||
                err?.message ||
                "Không thể tải danh sách dịch vụ."
            );
        } finally {
            setLoadingServices(false);
        }
    };

    /*
     * Ngày hôm nay
     */
    const getToday = () => {
        const today = new Date();

        const year = today.getFullYear();

        const month = String(
            today.getMonth() + 1
        ).padStart(2, "0");

        const day = String(
            today.getDate()
        ).padStart(2, "0");

        return `${year}-${month}-${day}`;
    };

    /*
     * Cho phép đặt trước 30 ngày
     */
    const getMaxDate = () => {
        const date = new Date();

        date.setDate(date.getDate() + 30);

        const year = date.getFullYear();

        const month = String(
            date.getMonth() + 1
        ).padStart(2, "0");

        const day = String(
            date.getDate()
        ).padStart(2, "0");

        return `${year}-${month}-${day}`;
    };

    /*
     * Chọn dịch vụ
     */
    const handleSelectService = (service) => {
        setSelectedService(service);

        setSelectedDate("");
        setSelectedSlot(null);
        setSlots([]);

        setError("");
        setSuccess("");
    };

    /*
     * Chọn ngày
     */
    const handleDateChange = async (event) => {
        const date = event.target.value;

        setSelectedDate(date);
        setSelectedSlot(null);
        setSlots([]);

        setError("");
        setSuccess("");

        if (!date) {
            return;
        }

        await loadSlots(date);
    };

    /*
     * Load slot
     */
    const loadSlots = async (date) => {
        try {
            setLoadingSlots(true);
            setError("");

            const data =
                await appointmentService.getAvailableSlots(
                    doctor.doctorId,
                    date
                );

            setSlots(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error(
                "Load appointment slots error:",
                err
            );

            setError(
                err?.response?.data?.message ||
                err?.message ||
                "Không thể tải khung giờ khám."
            );

            setSlots([]);
        } finally {
            setLoadingSlots(false);
        }
    };

    /*
     * Chọn slot
     */
    const handleSelectSlot = (slot) => {
        setSelectedSlot(slot);
        setError("");
        setSuccess("");
    };

    /*
     * Format tiền
     */
    const formatCurrency = (value) => {
        if (
            value === null ||
            value === undefined
        ) {
            return "Liên hệ";
        }

        return new Intl.NumberFormat(
            "vi-VN",
            {
                style: "currency",
                currency: "VND",
            }
        ).format(value);
    };

    /*
     * Format giờ
     */
    const formatTime = (time) => {
        if (!time) {
            return "";
        }

        return time.substring(0, 5);
    };

    /*
     * Format ngày
     */
    const formatDate = (date) => {
        if (!date) {
            return "";
        }

        return new Date(
            `${date}T00:00:00`
        ).toLocaleDateString(
            "vi-VN",
            {
                weekday: "long",
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
            }
        );
    };

    /*
     * Đặt lịch
     */
    const handleSubmit = async (event) => {
        event.preventDefault();

        setError("");
        setSuccess("");

        if (!selectedService) {
            setError(
                "Vui lòng chọn dịch vụ khám."
            );
            return;
        }

        if (!selectedDate) {
            setError(
                "Vui lòng chọn ngày khám."
            );
            return;
        }

        if (!selectedSlot) {
            setError(
                "Vui lòng chọn khung giờ khám."
            );
            return;
        }

        if (!reason.trim()) {
            setError(
                "Vui lòng nhập lý do khám."
            );
            return;
        }

        try {
            setBooking(true);

            const payload = {
                doctorId: doctor.doctorId,

                departmentId:
                    doctor.departmentId,

                serviceId:
                    selectedService.serviceId,

                slotId:
                    selectedSlot.slotId,

                reason: reason.trim(),

                note:
                    note.trim() || null,
            };

            const response =
                await appointmentService.create(
                    payload
                );

            /*
             * Backend trả:
             *
             * {
             *   message: "...",
             *   data: {...}
             * }
             */
            const appointment =
                response?.data;

            setSuccess(
                "Đặt lịch khám thành công!"
            );

            setTimeout(() => {
                if (
                    appointment?.appointmentId
                ) {
                    navigate(
                        `/appointments/${appointment.appointmentId}`
                    );
                } else {
                    navigate(
                        "/patient/appointments"
                    );
                }
            }, 800);

        } catch (err) {
            console.error(
                "Create appointment error:",
                err
            );

            setError(
                err?.response?.data?.message ||
                err?.message ||
                "Không thể đặt lịch khám."
            );
        } finally {
            setBooking(false);
        }
    };

    return (
        <div className="container py-4">

            {/* Back */}
            <button
                type="button"
                className="btn btn-link text-decoration-none px-0 mb-3"
                onClick={() =>
                    navigate(
                        "/appointments/doctors"
                    )
                }
            >
                ← Quay lại danh sách bác sĩ
            </button>

            <div className="row g-4">

                {/* ======================================
                    LEFT
                ====================================== */}
                <div className="col-lg-4">

                    {/* Doctor information */}
                    <div className="card border-0 shadow-sm mb-4">
                        <div className="card-body p-4">

                            <div className="d-flex align-items-center mb-4">

                                <div
                                    className="rounded-circle bg-primary bg-opacity-10 d-flex align-items-center justify-content-center me-3"
                                    style={{
                                        width: "70px",
                                        height: "70px",
                                        fontSize: "32px",
                                    }}
                                >
                                    👨‍⚕️
                                </div>

                                <div>

                                    <h5 className="fw-bold mb-1">
                                        {doctor.degree
                                            ? `${doctor.degree} `
                                            : ""}

                                        {doctor.fullName ||
                                            `Bác sĩ #${doctor.doctorId}`}
                                    </h5>

                                    <div className="text-primary">
                                        {doctor.position ||
                                            "Bác sĩ"}
                                    </div>

                                </div>

                            </div>

                            <hr />

                            <div className="mb-3">
                                <small className="text-muted">
                                    Chuyên khoa
                                </small>

                                <div className="fw-semibold">
                                    🏥{" "}
                                    {doctor.departmentName ||
                                        "Chưa cập nhật"}
                                </div>
                            </div>

                            <div className="mb-3">
                                <small className="text-muted">
                                    Chuyên môn
                                </small>

                                <div className="fw-semibold">
                                    🩺{" "}
                                    {doctor.specialization ||
                                        "Chưa cập nhật"}
                                </div>
                            </div>

                            <div className="mb-3">
                                <small className="text-muted">
                                    Kinh nghiệm
                                </small>

                                <div className="fw-semibold">
                                    🎓{" "}
                                    {doctor.experienceYears !=
                                    null
                                        ? `${doctor.experienceYears} năm`
                                        : "Chưa cập nhật"}
                                </div>
                            </div>

                            <div>
                                <small className="text-muted">
                                    Phí khám
                                </small>

                                <div className="fw-bold text-danger fs-5">
                                    {formatCurrency(
                                        doctor.consultationFee
                                    )}
                                </div>
                            </div>

                        </div>
                    </div>

                    {/* Selected service summary */}
                    {selectedService && (
                        <div className="card border-0 shadow-sm">
                            <div className="card-body p-4">

                                <h6 className="fw-bold mb-3">
                                    🩺 Dịch vụ đã chọn
                                </h6>

                                <div className="fw-semibold mb-1">
                                    {
                                        selectedService.serviceName
                                    }
                                </div>

                                <div className="text-danger fw-bold">
                                    {formatCurrency(
                                        selectedService.price
                                    )}
                                </div>

                                {selectedService.durationMinutes && (
                                    <small className="text-muted">
                                        Thời gian:{" "}
                                        {
                                            selectedService.durationMinutes
                                        }{" "}
                                        phút
                                    </small>
                                )}

                            </div>
                        </div>
                    )}

                </div>

                {/* ======================================
                    RIGHT
                ====================================== */}
                <div className="col-lg-8">

                    <div className="card border-0 shadow-sm">

                        <div className="card-body p-4">

                            <h4 className="fw-bold mb-4">
                                Đặt lịch khám
                            </h4>

                            {/* Error */}
                            {error && (
                                <div className="alert alert-danger">
                                    {error}
                                </div>
                            )}

                            {/* Success */}
                            {success && (
                                <div className="alert alert-success">
                                    {success}
                                </div>
                            )}

                            {/* =================================
                                STEP 1 - SERVICE
                            ================================= */}
                            <div className="mb-4">

                                <div className="d-flex justify-content-between align-items-center mb-2">

                                    <label className="form-label fw-semibold mb-0">
                                        1. Chọn dịch vụ khám
                                    </label>

                                    {services.length > 0 && (
                                        <small className="text-muted">
                                            {services.length} dịch vụ
                                        </small>
                                    )}

                                </div>

                                {loadingServices ? (
                                    <div className="text-center py-4">
                                        <div
                                            className="spinner-border text-primary"
                                            role="status"
                                        />

                                        <p className="text-muted mt-2 mb-0">
                                            Đang tải dịch vụ...
                                        </p>
                                    </div>
                                ) : services.length === 0 ? (
                                    <div className="alert alert-warning">
                                        Hiện chưa có dịch vụ
                                        khám cho chuyên khoa
                                        này.
                                    </div>
                                ) : (
                                    <div className="row g-3">

                                        {services.map(
                                            (service) => {

                                                const isSelected =
                                                    selectedService?.serviceId ===
                                                    service.serviceId;

                                                return (
                                                    <div
                                                        className="col-md-6"
                                                        key={
                                                            service.serviceId
                                                        }
                                                    >
                                                        <button
                                                            type="button"
                                                            className={`btn text-start w-100 h-100 p-3 ${
                                                                isSelected
                                                                    ? "btn-primary"
                                                                    : "btn-outline-primary"
                                                            }`}
                                                            onClick={() =>
                                                                handleSelectService(
                                                                    service
                                                                )
                                                            }
                                                        >

                                                            <div className="fw-bold mb-1">
                                                                {
                                                                    service.serviceName
                                                                }
                                                            </div>

                                                            {service.description && (
                                                                <div
                                                                    className={`small mb-2 ${
                                                                        isSelected
                                                                            ? "text-white-50"
                                                                            : "text-muted"
                                                                    }`}
                                                                >
                                                                    {
                                                                        service.description
                                                                    }
                                                                </div>
                                                            )}

                                                            <div className="d-flex justify-content-between align-items-center">

                                                                <strong>
                                                                    {formatCurrency(
                                                                        service.price
                                                                    )}
                                                                </strong>

                                                                {service.durationMinutes && (
                                                                    <small>
                                                                        {
                                                                            service.durationMinutes
                                                                        }{" "}
                                                                        phút
                                                                    </small>
                                                                )}

                                                            </div>

                                                        </button>
                                                    </div>
                                                );
                                            }
                                        )}

                                    </div>
                                )}

                            </div>

                            {/* =================================
                                STEP 2 - DATE
                            ================================= */}
                            <div className="mb-4">

                                <label className="form-label fw-semibold">
                                    2. Chọn ngày khám
                                </label>

                                <input
                                    type="date"
                                    className="form-control"
                                    value={selectedDate}
                                    min={getToday()}
                                    max={getMaxDate()}
                                    disabled={
                                        !selectedService
                                    }
                                    onChange={
                                        handleDateChange
                                    }
                                />

                                {!selectedService && (
                                    <small className="text-muted">
                                        Vui lòng chọn dịch vụ
                                        trước.
                                    </small>
                                )}

                                {selectedDate && (
                                    <small className="text-muted">
                                        {formatDate(
                                            selectedDate
                                        )}
                                    </small>
                                )}

                            </div>

                            {/* =================================
                                STEP 3 - SLOT
                            ================================= */}
                            <div className="mb-4">

                                <label className="form-label fw-semibold">
                                    3. Chọn khung giờ
                                </label>

                                {!selectedDate && (
                                    <div className="alert alert-light border">
                                        📅 Vui lòng chọn ngày
                                        khám để xem khung
                                        giờ.
                                    </div>
                                )}

                                {selectedDate &&
                                    loadingSlots && (
                                        <div className="text-center py-4">

                                            <div
                                                className="spinner-border text-primary"
                                                role="status"
                                            />

                                            <p className="text-muted mt-2 mb-0">
                                                Đang tải khung giờ...
                                            </p>

                                        </div>
                                    )}

                                {selectedDate &&
                                    !loadingSlots &&
                                    slots.length === 0 && (
                                        <div className="alert alert-warning">
                                            Không có khung giờ
                                            khám nào còn trống
                                            trong ngày này.
                                        </div>
                                    )}

                                {!loadingSlots &&
                                    slots.length > 0 && (
                                        <div className="row g-3">

                                            {slots.map(
                                                (slot) => {

                                                    const isSelected =
                                                        selectedSlot?.slotId ===
                                                        slot.slotId;

                                                    return (
                                                        <div
                                                            className="col-6 col-md-4"
                                                            key={
                                                                slot.slotId
                                                            }
                                                        >

                                                            <button
                                                                type="button"
                                                                className={`btn w-100 p-3 ${
                                                                    isSelected
                                                                        ? "btn-primary"
                                                                        : "btn-outline-primary"
                                                                }`}
                                                                onClick={() =>
                                                                    handleSelectSlot(
                                                                        slot
                                                                    )
                                                                }
                                                            >

                                                                <div className="fw-bold">
                                                                    {formatTime(
                                                                        slot.startTime
                                                                    )}{" "}
                                                                    -{" "}
                                                                    {formatTime(
                                                                        slot.endTime
                                                                    )}
                                                                </div>

                                                                <small>
                                                                    Còn{" "}
                                                                    {
                                                                        slot.remainingSlots
                                                                    }{" "}
                                                                    chỗ
                                                                </small>

                                                            </button>

                                                        </div>
                                                    );
                                                }
                                            )}

                                        </div>
                                    )}

                            </div>

                            {/* =================================
                                STEP 4 - REASON
                            ================================= */}
                            <div className="mb-4">

                                <label className="form-label fw-semibold">
                                    4. Lý do khám{" "}
                                    <span className="text-danger">
                                        *
                                    </span>
                                </label>

                                <textarea
                                    className="form-control"
                                    rows="3"
                                    maxLength="500"
                                    placeholder="Ví dụ: Đau đầu, khám định kỳ..."
                                    value={reason}
                                    onChange={(e) =>
                                        setReason(
                                            e.target.value
                                        )
                                    }
                                />

                                <div className="text-end">
                                    <small className="text-muted">
                                        {reason.length}/500
                                    </small>
                                </div>

                            </div>

                            {/* =================================
                                STEP 5 - NOTE
                            ================================= */}
                            <div className="mb-4">

                                <label className="form-label fw-semibold">
                                    5. Ghi chú
                                </label>

                                <textarea
                                    className="form-control"
                                    rows="3"
                                    maxLength="1000"
                                    placeholder="Thông tin thêm cho bác sĩ..."
                                    value={note}
                                    onChange={(e) =>
                                        setNote(
                                            e.target.value
                                        )
                                    }
                                />

                                <div className="text-end">
                                    <small className="text-muted">
                                        {note.length}/1000
                                    </small>
                                </div>

                            </div>

                            {/* =================================
                                SUMMARY
                            ================================= */}
                            {selectedService &&
                                selectedSlot && (
                                    <div className="alert alert-primary">

                                        <h6 className="fw-bold">
                                            📋 Xác nhận lịch khám
                                        </h6>

                                        <div className="mb-1">
                                            <strong>
                                                Bác sĩ:
                                            </strong>{" "}
                                            {doctor.fullName}
                                        </div>

                                        <div className="mb-1">
                                            <strong>
                                                Dịch vụ:
                                            </strong>{" "}
                                            {
                                                selectedService.serviceName
                                            }
                                        </div>

                                        <div className="mb-1">
                                            <strong>
                                                Ngày:
                                            </strong>{" "}
                                            {formatDate(
                                                selectedDate
                                            )}
                                        </div>

                                        <div className="mb-1">
                                            <strong>
                                                Giờ:
                                            </strong>{" "}
                                            {formatTime(
                                                selectedSlot.startTime
                                            )}{" "}
                                            -{" "}
                                            {formatTime(
                                                selectedSlot.endTime
                                            )}
                                        </div>

                                        <div>
                                            <strong>
                                                Chi phí dịch vụ:
                                            </strong>{" "}
                                            <span className="text-danger fw-bold">
                                                {formatCurrency(
                                                    selectedService.price
                                                )}
                                            </span>
                                        </div>

                                    </div>
                                )}

                            {/* =================================
                                SUBMIT
                            ================================= */}
                            <button
                                type="button"
                                className="btn btn-primary w-100 py-2"
                                disabled={
                                    booking ||
                                    !selectedService ||
                                    !selectedSlot
                                }
                                onClick={
                                    handleSubmit
                                }
                            >
                                {booking ? (
                                    <>
                                        <span
                                            className="spinner-border spinner-border-sm me-2"
                                            role="status"
                                        />

                                        Đang đặt lịch...
                                    </>
                                ) : (
                                    "✓ Xác nhận đặt lịch"
                                )}
                            </button>

                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
}