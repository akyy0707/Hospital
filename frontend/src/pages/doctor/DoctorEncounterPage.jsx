import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import appointmentService from "../../services/appointmentService";
import departmentService from "../../services/departmentService";
import doctorService from "../../services/doctorService";
import EncounterServiceOrders from "../../components/EncounterServiceOrders";
import AppSelect from "../../components/AppSelect";

export default function DoctorEncounterPage() {
    const { encounterId } = useParams();
    const [encounter, setEncounter] = useState(null);
    const [departments, setDepartments] = useState([]);
    const [doctors, setDoctors] = useState([]);
    const [departmentId, setDepartmentId] = useState("");
    const [doctorId, setDoctorId] = useState("");
    const [reason, setReason] = useState("");
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [transferred, setTransferred] = useState(false);
    const [closing, setClosing] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    useEffect(() => {
        let isCurrent = true;

        Promise.all([
            appointmentService.getEncounter(encounterId),
            departmentService.getAll(),
            doctorService.getAll(),
        ])
            .then(([encounterData, departmentData, doctorData]) => {
                if (!isCurrent) return;
                setEncounter(encounterData);
                setDepartments(departmentData.filter((item) => item.isActive));
                setDoctors(doctorData.filter((item) => item.isActive));
            })
            .catch((requestError) => {
                if (!isCurrent) return;
                setError(
                    requestError?.response?.data?.message ||
                    "Không thể tải lượt khám. Hãy kiểm tra quyền truy cập và thử lại."
                );
            })
            .finally(() => {
                if (isCurrent) setLoading(false);
            });

        return () => {
            isCurrent = false;
        };
    }, [encounterId]);

    const targetDepartments = useMemo(
        () => departments.filter((item) => item.departmentId !== encounter?.departmentId),
        [departments, encounter?.departmentId]
    );

    const targetDoctors = useMemo(
        () => doctors.filter((item) => item.departmentId === Number(departmentId)),
        [doctors, departmentId]
    );

    const handleDepartmentChange = (event) => {
        setDepartmentId(event.target.value);
        setDoctorId("");
    };

    const handleReferral = async (event) => {
        event.preventDefault();
        setError("");
        setNotice("");
        setSubmitting(true);

        try {
            const referral = await appointmentService.referEncounter(encounterId, {
                toDepartmentId: Number(departmentId),
                toDoctorId: Number(doctorId),
                reason: reason.trim(),
            });
            setEncounter((current) => ({
                ...current,
                departmentId: referral.toDepartmentId,
                departmentName: referral.toDepartmentName,
                doctorId: referral.toDoctorId,
                doctorName: referral.toDoctorName,
                referrals: [...current.referrals, referral],
            }));
            setTransferred(true);
            setNotice(
                `Đã chuyển lượt khám đến ${referral.toDepartmentName} — ${referral.toDoctorName}.`
            );
            setDepartmentId("");
            setDoctorId("");
            setReason("");
        } catch (requestError) {
            setError(
                requestError?.response?.data?.message ||
                "Không thể chuyển khoa lượt khám. Hãy kiểm tra trạng thái và thử lại."
            );
        } finally {
            setSubmitting(false);
        }
    };

    const handleClose = async () => {
        if (!window.confirm("Kết thúc lượt khám? Sau khi kết thúc, bệnh án sẽ được khoá và không thể chỉ định thêm.")) {
            return;
        }
        setError("");
        setNotice("");
        setClosing(true);
        try {
            const closed = await appointmentService.closeEncounter(encounterId);
            setEncounter((current) => ({ ...current, ...closed }));
            setNotice("Đã kết thúc lượt khám.");
        } catch (requestError) {
            setError(
                requestError?.response?.data?.message ||
                "Không thể kết thúc lượt khám."
            );
        } finally {
            setClosing(false);
        }
    };

    if (loading) {
        return <div className="text-secondary">Đang tải hồ sơ lượt khám...</div>;
    }

    if (!encounter) {
        return (
            <div>
                <div className="alert alert-danger">{error || "Không tìm thấy lượt khám."}</div>
                <Link to="/doctor/appointments" className="btn btn-outline-primary">
                    Quay lại lịch khám
                </Link>
            </div>
        );
    }

    return (
        <div className="container-fluid">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
                <div>
                    <h1 className="h3 fw-bold mb-1">Hồ sơ lượt khám #{encounter.encounterId}</h1>
                    <p className="text-secondary mb-0">
                        Lịch {encounter.appointmentCode} · trạng thái {encounter.status}
                    </p>
                </div>
                <Link to="/doctor/appointments" className="btn btn-outline-primary">
                    Quay lại lịch khám
                </Link>
            </div>

            {error && <div className="alert alert-danger">{error}</div>}
            {notice && <div className="alert alert-success">{notice}</div>}

            <section className="card border-0 shadow-sm mb-4" aria-labelledby="encounter-details-heading">
                <div className="card-body p-4">
                    <h2 id="encounter-details-heading" className="h5 fw-bold mb-3">
                        Thông tin lượt khám
                    </h2>
                    <dl className="row mb-0">
                        <dt className="col-sm-3">Bệnh nhân</dt>
                        <dd className="col-sm-9">{encounter.patientName}</dd>
                        <dt className="col-sm-3">Bác sĩ phụ trách</dt>
                        <dd className="col-sm-9">{encounter.doctorName}</dd>
                        <dt className="col-sm-3">Khoa hiện tại</dt>
                        <dd className="col-sm-9">{encounter.departmentName}</dd>
                        <dt className="col-sm-3">Check-in</dt>
                        <dd className="col-sm-9">
                            {encounter.checkedInAt
                                ? new Date(encounter.checkedInAt).toLocaleString("vi-VN")
                                : "Chưa check-in"}
                        </dd>
                    </dl>
                </div>
            </section>

            <EncounterServiceOrders encounter={encounter} />

            <section className="card border-0 shadow-sm mb-4" aria-labelledby="referral-history-heading">
                <div className="card-body p-4">
                    <h2 id="referral-history-heading" className="h5 fw-bold mb-3">
                        Lịch sử chuyển khoa
                    </h2>
                    {encounter.referrals?.length ? (
                        <ol className="list-group list-group-numbered">
                            {encounter.referrals.map((referral) => (
                                <li className="list-group-item" key={referral.encounterReferralId}>
                                    <div className="fw-semibold">
                                        {referral.fromDepartmentName} → {referral.toDepartmentName}
                                    </div>
                                    <div>
                                        {referral.fromDoctorName} → {referral.toDoctorName}
                                    </div>
                                    <div>{referral.reason}</div>
                                    <small className="text-secondary">
                                        {new Date(referral.createdAt).toLocaleString("vi-VN")}
                                    </small>
                                </li>
                            ))}
                        </ol>
                    ) : (
                        <p className="text-secondary mb-0">Chưa có lần chuyển khoa nào.</p>
                    )}
                </div>
            </section>

            {encounter.status === "Open" && (
                <section className="card border-0 shadow-sm mb-4" aria-labelledby="close-encounter-heading">
                    <div className="card-body p-4 d-flex flex-wrap justify-content-between align-items-center gap-3">
                        <div>
                            <h2 id="close-encounter-heading" className="h5 fw-bold mb-1">Kết thúc lượt khám</h2>
                            <p className="text-secondary mb-0">
                                Cần có bệnh án và mọi chỉ định cận lâm sàng đã có kết quả hoặc đã huỷ.
                            </p>
                        </div>
                        <div className="d-flex gap-2">
                            <Link
                                to={`/medical-record?patientId=${encounter.patientId}&appointmentId=${encounter.appointmentId}&name=${encodeURIComponent(encounter.patientName)}`}
                                className="btn btn-outline-primary"
                            >
                                Lập bệnh án / đơn thuốc
                            </Link>
                            <button type="button" className="btn btn-success" onClick={handleClose} disabled={closing}>
                                {closing ? "Đang xử lý..." : "Kết thúc lượt khám"}
                            </button>
                        </div>
                    </div>
                </section>
            )}

            {encounter.status === "Open" && !transferred && (
                <section className="card border-0 shadow-sm" aria-labelledby="refer-encounter-heading">
                    <div className="card-body p-4">
                        <h2 id="refer-encounter-heading" className="h5 fw-bold mb-3">
                            Chuyển khoa
                        </h2>
                        <form onSubmit={handleReferral}>
                            <div className="row g-3">
                                <div className="col-md-6">
                                    <label className="form-label" htmlFor="referral-department">
                                        Khoa tiếp nhận
                                    </label>
                                    <AppSelect
                                        id="referral-department"
                                        value={departmentId}
                                        onChange={handleDepartmentChange}
                                        required
                                    >
                                        <option value="">Chọn khoa</option>
                                        {targetDepartments.map((department) => (
                                            <option
                                                key={department.departmentId}
                                                value={department.departmentId}
                                            >
                                                {department.departmentName}
                                            </option>
                                        ))}
                                    </AppSelect>
                                </div>
                                <div className="col-md-6">
                                    <label className="form-label" htmlFor="referral-doctor">
                                        Bác sĩ tiếp nhận
                                    </label>
                                    <AppSelect
                                        id="referral-doctor"
                                        value={doctorId}
                                        onChange={(event) => setDoctorId(event.target.value)}
                                        disabled={!departmentId}
                                        required
                                    >
                                        <option value="">Chọn bác sĩ</option>
                                        {targetDoctors.map((doctor) => (
                                            <option key={doctor.doctorId} value={doctor.doctorId}>
                                                {doctor.fullName}
                                            </option>
                                        ))}
                                    </AppSelect>
                                </div>
                                <div className="col-12">
                                    <label className="form-label" htmlFor="referral-reason">
                                        Lý do chuyển khoa
                                    </label>
                                    <textarea
                                        id="referral-reason"
                                        className="form-control"
                                        rows="3"
                                        minLength="5"
                                        maxLength="1000"
                                        value={reason}
                                        onChange={(event) => setReason(event.target.value)}
                                        required
                                    />
                                </div>
                                <div className="col-12">
                                    <button
                                        className="btn btn-primary"
                                        type="submit"
                                        disabled={submitting || !targetDoctors.length}
                                    >
                                        {submitting ? "Đang chuyển..." : "Xác nhận chuyển khoa"}
                                    </button>
                                    {!targetDoctors.length && departmentId && (
                                        <span className="text-secondary ms-3">
                                            Khoa này chưa có bác sĩ đang hoạt động.
                                        </span>
                                    )}
                                </div>
                            </div>
                        </form>
                    </div>
                </section>
            )}
        </div>
    );
}
