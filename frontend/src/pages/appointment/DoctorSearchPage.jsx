import { useEffect, useMemo, useState, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import doctorService from "../../services/doctorService";
import serviceService from "../../services/serviceService";
import "../../styles/patient-portal.css";

const normalizeSearchText = (value) =>
    String(value ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/gi, "d")
        .toLocaleLowerCase("vi")
        .replace(/\s+/g, " ")
        .trim();

export default function DoctorSearchPage() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    const [doctors, setDoctors] = useState([]);
    const [services, setServices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadingServices, setLoadingServices] = useState(true);
    const [error, setError] = useState("");

    const [bookingMode, setBookingMode] = useState("doctor");
    const [search, setSearch] = useState(() => searchParams.get("search") || "");
    const [department, setDepartment] = useState("");
    const [specialization, setSpecialization] = useState("");
    const [selectedServiceId, setSelectedServiceId] = useState("");


    const loadDoctors = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const data = await doctorService.getAll();

            setDoctors(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error("Load doctors error:", err);

            setError(
                err?.response?.data?.message ||
                "Không thể tải danh sách bác sĩ."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    const loadServices = useCallback(async () => {
        try {
            setLoadingServices(true);
            const data = await serviceService.getAll();
            setServices(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error("Load services error:", err);
            setError(
                err?.response?.data?.message ||
                "Không thể tải danh sách dịch vụ."
            );
        } finally {
            setLoadingServices(false);
        }
    }, []);

    useEffect(() => {
        const run = async () => {
            await Promise.all([loadDoctors(), loadServices()]);
        };
        run();
    }, [loadDoctors, loadServices]);

    /*
     * Lấy danh sách khoa không trùng
     */
    const departments = useMemo(() => {
        return [
            ...new Map(
                doctors
                    .filter((doctor) => doctor.departmentId)
                    .map((doctor) => [
                        doctor.departmentId,
                        doctor.departmentName,
                    ])
            ).entries(),
        ];
    }, [doctors]);

    /*
     * Lấy danh sách chuyên môn không trùng
     */
    const specializations = useMemo(() => {
        return [
            ...new Set(
                doctors
                    .map((doctor) => doctor.specialization)
                    .filter(Boolean)
            ),
        ];
    }, [doctors]);

    /*
     * Filter bác sĩ
     */
    const filteredDoctors = useMemo(() => {
        const keyword = normalizeSearchText(search);
        const selectedService = services.find(
            (service) => String(service.serviceId) === String(selectedServiceId)
        );

        return doctors.filter((doctor) => {
            const doctorName =
                doctor.fullName ||
                doctor.doctorName ||
                doctor.userName ||
                "";
            const searchableText = normalizeSearchText(
                [doctorName, doctor.doctorCode, doctor.specialization]
                    .filter(Boolean)
                    .join(" ")
            );

            const matchesSearch =
                !keyword ||
                keyword
                    .split(" ")
                    .every((term) => searchableText.includes(term));

            const matchesDepartment =
                !department ||
                String(doctor.departmentId) === String(department);

            const matchesSpecialization =
                !specialization ||
                doctor.specialization === specialization;

            const matchesService =
                bookingMode !== "service" ||
                !selectedService ||
                String(doctor.departmentId) === String(selectedService.departmentId);

            return (
                matchesSearch &&
                matchesDepartment &&
                matchesSpecialization &&
                matchesService
            );
        });
    }, [
        doctors,
        services,
        selectedServiceId,
        bookingMode,
        search,
        department,
        specialization,
    ]);

    const getDoctorName = (doctor) => {
        return (
            doctor.fullName ||
            doctor.doctorName ||
            doctor.userName ||
            `Bác sĩ #${doctor.doctorId}`
        );
    };

    const formatCurrency = (value) => {
        if (value === null || value === undefined) {
            return "Liên hệ";
        }

        return new Intl.NumberFormat("vi-VN", {
            style: "currency",
            currency: "VND",
        }).format(value);
    };

    const handleBookAppointment = (doctor) => {
        const selectedService = services.find(
            (service) => String(service.serviceId) === String(selectedServiceId)
        );

        navigate("/appointments/book", {
            state: {
                doctor,
                selectedService:
                    bookingMode === "service" ? selectedService : null,
            },
        });
    };

    const handleViewDoctor = (doctorId) => {
        navigate(`/doctors/${doctorId}`);
    };

    const clearFilters = () => {
        setSearch("");
        setDepartment("");
        setSpecialization("");
        setSelectedServiceId("");
    };

    return (
        <div className="container py-4 appointment-page doctor-search-page">
            {/* Header */}
            <div className="mb-4">
                <h2 className="fw-bold mb-2">
                    Tìm bác sĩ
                </h2>

                <p className="text-muted mb-0">
                    Tìm kiếm bác sĩ phù hợp và đặt lịch khám
                    trực tuyến.
                </p>
                <button
                    type="button"
                    className="btn btn-outline-primary mt-3"
                    onClick={() => navigate("/appointments/book-by-department")}
                >
                    Đặt theo khoa, tự phân bác sĩ
                </button>
            </div>

            <div className="appointment-flow-switch mb-4" role="tablist" aria-label="Cách đặt lịch">
                <button
                    type="button"
                    className={bookingMode === "doctor" ? "active" : ""}
                    onClick={() => {
                        setBookingMode("doctor");
                        setSelectedServiceId("");
                    }}
                >
                    Chọn khoa và bác sĩ
                </button>
                <button
                    type="button"
                    className={bookingMode === "service" ? "active" : ""}
                    onClick={() => setBookingMode("service")}
                >
                    Chọn dịch vụ trước
                </button>
            </div>

            {/* Search + Filter */}
            <div className="card border-0 shadow-sm mb-4">
                <div className="card-body p-4">
                    <div className="row g-3">

                        {/* Search */}
                        <div className={bookingMode === "service" ? "col-lg-4" : "col-lg-5"}>
                            <label className="form-label fw-semibold">
                                Tên bác sĩ hoặc chuyên ngành
                            </label>

                            <div className="input-group">
                                <input
                                    type="text"
                                    className="form-control"
                                    placeholder="Nhập tên bác sĩ hoặc chuyên ngành..."
                                    value={search}
                                    onChange={(e) =>
                                        setSearch(e.target.value)
                                    }
                                />
                            </div>

                        </div>

                        {bookingMode === "service" && (
                            <div className="col-lg-4">
                                <label className="form-label fw-semibold">
                                    Dịch vụ khám
                                </label>
                                <select
                                    className="form-select"
                                    value={selectedServiceId}
                                    onChange={(event) =>
                                        setSelectedServiceId(event.target.value)
                                    }
                                    disabled={loadingServices}
                                >
                                    <option value="">
                                        {loadingServices
                                            ? "Đang tải dịch vụ..."
                                            : "Chọn dịch vụ khám"}
                                    </option>
                                    {services.map((service) => (
                                        <option
                                            key={service.serviceId}
                                            value={service.serviceId}
                                        >
                                            {service.serviceName}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}

                        {/* Department */}
                        <div className={bookingMode === "service" ? "col-lg-3" : "col-lg-3"}>
                            <label className="form-label fw-semibold">
                                Chuyên khoa
                            </label>

                            <select
                                className="form-select"
                                value={department}
                                onChange={(e) =>
                                    setDepartment(e.target.value)
                                }
                            >
                                <option value="">
                                    Tất cả chuyên khoa
                                </option>

                                {departments.map(
                                    ([id, name]) => (
                                        <option
                                            key={id}
                                            value={id}
                                        >
                                            {name}
                                        </option>
                                    )
                                )}
                            </select>
                        </div>

                        {/* Specialization */}
                        <div className="col-lg-3">
                            <label className="form-label fw-semibold">
                                Chuyên môn
                            </label>

                            <select
                                className="form-select"
                                value={specialization}
                                onChange={(e) =>
                                    setSpecialization(
                                        e.target.value
                                    )
                                }
                            >
                                <option value="">
                                    Tất cả chuyên môn
                                </option>

                                {specializations.map(
                                    (item) => (
                                        <option
                                            key={item}
                                            value={item}
                                        >
                                            {item}
                                        </option>
                                    )
                                )}
                            </select>
                        </div>

                        {/* Clear */}
                        <div className="col-lg-1 d-flex align-items-end">
                            <button
                                type="button"
                                className="btn btn-outline-secondary w-100"
                                onClick={clearFilters}
                                title="Xóa bộ lọc"
                            >
                                Đặt lại
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Result */}
            <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="fw-bold mb-0">
                    Danh sách bác sĩ
                </h5>

                {!loading && (
                    <span className="text-muted">
                        {filteredDoctors.length} bác sĩ
                    </span>
                )}
            </div>

            {/* Loading */}
            {loading && (
                <div className="text-center py-5">
                    <div
                        className="spinner-border text-primary"
                        role="status"
                    />

                    <p className="text-muted mt-3">
                        Đang tải danh sách bác sĩ...
                    </p>
                </div>
            )}

            {/* Error */}
            {!loading && error && (
                <div className="alert alert-danger">
                    <strong>Lỗi:</strong> {error}

                    <button
                        className="btn btn-sm btn-outline-danger ms-3"
                        onClick={loadDoctors}
                    >
                        Thử lại
                    </button>
                </div>
            )}

            {/* Empty */}
            {!loading &&
                !error &&
                filteredDoctors.length === 0 && (
                    <div className="card border-0 shadow-sm">
                        <div className="card-body text-center py-5">
                            <h5>
                                Không tìm thấy bác sĩ
                            </h5>

                            <p className="text-muted">
                                Hãy thử thay đổi từ khóa hoặc
                                bộ lọc tìm kiếm.
                            </p>

                            <button
                                className="btn btn-outline-primary"
                                onClick={clearFilters}
                            >
                                Xóa bộ lọc
                            </button>
                        </div>
                    </div>
                )}

            {/* Doctor cards */}
            {!loading &&
                !error &&
                filteredDoctors.length > 0 && (
                    <div className="row g-4">
                        {filteredDoctors.map((doctor) => (
                            <div
                                className="col-md-6 col-xl-4"
                                key={doctor.doctorId}
                            >
                                <div className="card h-100 border-0 shadow-sm">

                                    <div className="card-body p-4">

                                        {/* Avatar */}
                                        <div className="d-flex align-items-center mb-3">

                                            <div
                                                className="rounded-circle bg-primary bg-opacity-10 d-flex align-items-center justify-content-center me-3"
                                                style={{
                                                    width: 64,
                                                    height: 64,
                                                    fontSize: 28,
                                                }}
                                            >
                                                {getDoctorName(doctor).charAt(0)}
                                            </div>

                                            <div>
                                                <h5 className="fw-bold mb-1">
                                                    {doctor.degree
                                                        ? `${doctor.degree} `
                                                        : ""}
                                                    {getDoctorName(
                                                        doctor
                                                    )}
                                                </h5>

                                                <span className="text-primary">
                                                    {doctor.position ||
                                                        "Bác sĩ"}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Department */}
                                        <div className="mb-2">
                                            <span className="text-muted">
                                                Khoa:
                                            </span>{" "}
                                            <strong>
                                                {doctor.departmentName ||
                                                    "Chưa cập nhật"}
                                            </strong>
                                        </div>

                                        {/* Specialization */}
                                        <div className="mb-2">
                                            <span className="text-muted">
                                                Chuyên môn:
                                            </span>{" "}
                                            <span>
                                                {doctor.specialization ||
                                                    "Chưa cập nhật"}
                                            </span>
                                        </div>

                                        {/* Experience */}
                                        <div className="mb-2">
                                            <span className="text-muted">
                                                Kinh nghiệm:
                                            </span>{" "}
                                            <span>
                                                {doctor.experienceYears !=
                                                    null
                                                    ? `${doctor.experienceYears} năm`
                                                    : "Chưa cập nhật"}
                                            </span>
                                        </div>

                                        {/* Fee */}
                                        <div className="mb-3">
                                            <span className="text-muted">
                                                Phí khám:
                                            </span>{" "}
                                            <strong className="text-danger">
                                                {formatCurrency(
                                                    doctor.consultationFee
                                                )}
                                            </strong>
                                        </div>

                                        {/* Introduction */}
                                        {doctor.introduction && (
                                            <p
                                                className="text-muted small mb-3"
                                                style={{
                                                    display:
                                                        "-webkit-box",
                                                    WebkitLineClamp: 2,
                                                    WebkitBoxOrient:
                                                        "vertical",
                                                    overflow:
                                                        "hidden",
                                                }}
                                            >
                                                {
                                                    doctor.introduction
                                                }
                                            </p>
                                        )}

                                        {/* Actions */}
                                        <div className="d-flex gap-2 mt-auto">

                                            <button
                                                type="button"
                                                className="btn btn-outline-primary flex-fill"
                                                onClick={() =>
                                                    handleViewDoctor(
                                                        doctor.doctorId
                                                    )
                                                }
                                            >
                                                Xem hồ sơ
                                            </button>

                                            <button
                                                type="button"
                                                className="btn btn-primary flex-fill"
                                                disabled={
                                                    doctor.isActive === false ||
                                                    (bookingMode === "service" &&
                                                        !selectedServiceId)
                                                }
                                                onClick={() =>
                                                    handleBookAppointment(
                                                        doctor
                                                    )
                                                }
                                            >
                                                Đặt lịch
                                            </button>

                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
        </div>
    );
}