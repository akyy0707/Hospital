import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import appointmentService from "../../services/appointmentService";
import departmentService from "../../services/departmentService";
import serviceService from "../../services/serviceService";
import "../../styles/patient-portal.css";

function getToday() {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${now.getFullYear()}-${month}-${day}`;
}

function getMaxDate() {
    const date = new Date();
    date.setDate(date.getDate() + 30);
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${date.getFullYear()}-${month}-${day}`;
}

export default function AutoBookAppointmentPage() {
    const navigate = useNavigate();
    const [departments, setDepartments] = useState([]);
    const [services, setServices] = useState([]);
    const [departmentId, setDepartmentId] = useState("");
    const [serviceId, setServiceId] = useState("");
    const [date, setDate] = useState(getToday());
    const [slots, setSlots] = useState([]);
    const [selectedSlot, setSelectedSlot] = useState(null);
    const [reason, setReason] = useState("");
    const [note, setNote] = useState("");
    const [loading, setLoading] = useState(true);
    const [loadingServices, setLoadingServices] = useState(false);
    const [loadingSlots, setLoadingSlots] = useState(false);
    const [booking, setBooking] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        departmentService.getAll()
            .then((data) => setDepartments(Array.isArray(data) ? data : []))
            .catch((err) => {
                setError(
                    err?.response?.data?.message ||
                    err?.message ||
                    "Không thể tải danh sách khoa."
                );
            })
            .finally(() => setLoading(false));
    }, []);

    const handleDepartmentChange = async (event) => {
        const nextDepartmentId = event.target.value;
        setDepartmentId(nextDepartmentId);
        setServices([]);
        setServiceId("");
        setSlots([]);
        setSelectedSlot(null);
        setError("");
        if (!nextDepartmentId) return;

        try {
            setLoadingServices(true);
            const data = await serviceService.getByDepartment(nextDepartmentId);
            setServices(Array.isArray(data) ? data : []);
        } catch (err) {
            setError(
                err?.response?.data?.message ||
                err?.message ||
                "Không thể tải dịch vụ của khoa."
            );
        } finally {
            setLoadingServices(false);
        }
    };

    const searchSlots = async () => {
        if (!departmentId || !date) {
            setError("Vui lòng chọn khoa và ngày khám.");
            return;
        }

        try {
            setLoadingSlots(true);
            setError("");
            setSelectedSlot(null);
            const data = await appointmentService.getAutoAvailableSlots(
                departmentId,
                date,
                serviceId || undefined
            );
            setSlots(Array.isArray(data) ? data : []);
            if (!data?.length) {
                setError("Khoa chưa có khung giờ trống vào ngày đã chọn.");
            }
        } catch (err) {
            setError(
                err?.response?.data?.message ||
                err?.message ||
                "Không thể tải khung giờ."
            );
            setSlots([]);
        } finally {
            setLoadingSlots(false);
        }
    };

    const submit = async (event) => {
        event.preventDefault();
        if (!selectedSlot) {
            setError("Vui lòng chọn khung giờ khám.");
            return;
        }
        if (!reason.trim()) {
            setError("Vui lòng nhập lý do khám.");
            return;
        }

        try {
            setBooking(true);
            setError("");
            const response = await appointmentService.createAuto({
                departmentId: Number(departmentId),
                serviceId: serviceId ? Number(serviceId) : null,
                slotDate: date,
                startTime: selectedSlot.startTime,
                reason: reason.trim(),
                note: note.trim() || null,
            });
            const appointment = response?.data;
            if (!appointment?.appointmentId) {
                throw new Error("Đặt lịch thành công nhưng không nhận được mã lịch hẹn.");
            }
            navigate(`/appointments/${appointment.appointmentId}`);
        } catch (err) {
            setError(
                err?.response?.data?.message ||
                err?.message ||
                "Không thể đặt lịch."
            );
        } finally {
            setBooking(false);
        }
    };

    return (
        <div className="container py-4 appointment-page">
            <button
                type="button"
                className="btn btn-link text-decoration-none px-0 mb-3"
                onClick={() => navigate("/appointments/doctors")}
            >
                ← Quay lại tìm bác sĩ
            </button>
            <div className="mb-4">
                <h1 className="h3 fw-bold">Đặt lịch theo khoa</h1>
                <p className="text-muted mb-0">
                    Chọn khoa, dịch vụ nếu cần và thời gian mong muốn. Hệ thống sẽ tự phân công bác sĩ còn lịch phù hợp.
                </p>
            </div>

            {error && <div className="alert alert-danger">{error}</div>}

            <form onSubmit={submit} className="card border-0 shadow-sm">
                <div className="card-body p-4">
                    <div className="row g-3">
                        <div className="col-md-6">
                            <label htmlFor="department" className="form-label fw-semibold">Khoa</label>
                            <select
                                id="department"
                                className="form-select"
                                value={departmentId}
                                onChange={handleDepartmentChange}
                                disabled={loading}
                                required
                            >
                                <option value="">Chọn khoa</option>
                                {departments.map((department) => (
                                    <option key={department.departmentId} value={department.departmentId}>
                                        {department.departmentName}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="col-md-6">
                            <label htmlFor="service" className="form-label fw-semibold">Dịch vụ (không bắt buộc)</label>
                            <select
                                id="service"
                                className="form-select"
                                value={serviceId}
                                onChange={(event) => {
                                    setServiceId(event.target.value);
                                    setSlots([]);
                                    setSelectedSlot(null);
                                }}
                                disabled={!departmentId || loadingServices}
                            >
                                <option value="">
                                    {loadingServices ? "Đang tải dịch vụ..." : "Để khoa phân loại dịch vụ"}
                                </option>
                                {services.map((service) => (
                                    <option key={service.serviceId} value={service.serviceId}>
                                        {service.serviceName}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="col-md-6">
                            <label htmlFor="appointment-date" className="form-label fw-semibold">Ngày khám</label>
                            <input
                                id="appointment-date"
                                type="date"
                                className="form-control"
                                min={getToday()}
                                max={getMaxDate()}
                                value={date}
                                onChange={(event) => {
                                    setDate(event.target.value);
                                    setSlots([]);
                                    setSelectedSlot(null);
                                }}
                                required
                            />
                        </div>
                        <div className="col-md-6 d-flex align-items-end">
                            <button
                                type="button"
                                className="btn btn-outline-primary"
                                onClick={searchSlots}
                                disabled={loadingSlots || !departmentId || !date}
                            >
                                {loadingSlots ? "Đang tìm giờ..." : "Tìm khung giờ"}
                            </button>
                        </div>
                    </div>

                    {slots.length > 0 && (
                        <fieldset className="mt-4">
                            <legend className="form-label fw-semibold">Khung giờ còn trống</legend>
                            <div className="d-flex flex-wrap gap-2">
                                {slots.map((slot) => {
                                    const selected = selectedSlot?.startTime === slot.startTime;
                                    return (
                                        <button
                                            key={`${slot.startTime}-${slot.endTime}`}
                                            type="button"
                                            className={`btn ${selected ? "btn-primary" : "btn-outline-primary"}`}
                                            onClick={() => setSelectedSlot(slot)}
                                        >
                                            {slot.startTime.slice(0, 5)} - {slot.endTime.slice(0, 5)}
                                            <span className="d-block small">
                                                {slot.availableCount} lượt trống
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                            <div className="form-text mt-2">
                                Bác sĩ được chọn tự động sau khi bạn xác nhận đặt lịch.
                            </div>
                        </fieldset>
                    )}

                    <div className="row g-3 mt-2">
                        <div className="col-12">
                            <label htmlFor="reason" className="form-label fw-semibold">Lý do khám</label>
                            <textarea
                                id="reason"
                                className="form-control"
                                rows="3"
                                maxLength="500"
                                value={reason}
                                onChange={(event) => setReason(event.target.value)}
                                required
                            />
                        </div>
                        <div className="col-12">
                            <label htmlFor="note" className="form-label fw-semibold">Ghi chú (không bắt buộc)</label>
                            <textarea
                                id="note"
                                className="form-control"
                                rows="2"
                                maxLength="1000"
                                value={note}
                                onChange={(event) => setNote(event.target.value)}
                            />
                        </div>
                    </div>
                    <button
                        type="submit"
                        className="btn btn-primary mt-4"
                        disabled={booking || !selectedSlot}
                    >
                        {booking ? "Đang đặt lịch..." : "Đặt lịch và để hệ thống phân bác sĩ"}
                    </button>
                </div>
            </form>
        </div>
    );
}
