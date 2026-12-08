import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import patientService from "../../services/patientService";
import api from "../../services/api";
import { formatDate, formatMoney } from "../../utils/format";

const ITEM_STATUS = {
    Pending: "Đang chờ",
    InProgress: "Đang thực hiện",
    Completed: "Đã có kết quả",
    Cancelled: "Đã huỷ",
};

const DISPENSE_STATUS = {
    NotDispensed: "Chưa cấp thuốc",
    PartiallyDispensed: "Đã cấp một phần",
    Dispensed: "Đã cấp đủ",
};

async function downloadResultFile(fileUrl, setError) {
    if (!fileUrl.startsWith("/api/LabResults/items/")) {
        window.open(fileUrl, "_blank", "noopener,noreferrer");
        return;
    }

    try {
        const { data } = await api.get(fileUrl.slice("/api".length), { responseType: "blob" });
        const objectUrl = URL.createObjectURL(data);
        const link = document.createElement("a");
        link.href = objectUrl;
        link.download = `lab-result.${data.type === "image/png" ? "png" : "jpg"}`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch (requestError) {
        setError(requestError?.response?.data?.message || "Không thể tải ảnh kết quả.");
    }
}

function Section({ title, children }) {
    return (
        <section className="card border-0 shadow-sm mb-4">
            <div className="card-body p-4">
                <h2 className="h5 fw-bold mb-3">{title}</h2>
                {children}
            </div>
        </section>
    );
}

function Field({ label, value }) {
    if (!value) return null;
    return (
        <>
            <dt className="col-sm-3">{label}</dt>
            <dd className="col-sm-9">{value}</dd>
        </>
    );
}

export default function PatientEncounterDetailPage() {
    const { encounterId } = useParams();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let current = true;
        patientService
            .getMyEncounter(encounterId)
            .then((result) => {
                if (current) setData(result);
            })
            .catch((err) => {
                if (current) setError(err?.response?.data?.message || "Không thể tải lượt khám.");
            })
            .finally(() => {
                if (current) setLoading(false);
            });
        return () => {
            current = false;
        };
    }, [encounterId]);

    if (loading) {
        return <div className="container py-5 text-secondary">Đang tải lượt khám...</div>;
    }

    if (!data) {
        return (
            <div className="container py-4">
                <div className="alert alert-danger">{error || "Không tìm thấy lượt khám."}</div>
                <Link to="/patient/encounters" className="btn btn-outline-primary">Quay lại</Link>
            </div>
        );
    }

    const record = data.medicalRecord;

    return (
        <div className="container py-4">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
                <div>
                    <h1 className="h3 fw-bold mb-1">Lượt khám {data.appointmentCode}</h1>
                    <p className="text-secondary mb-0">
                        {new Date(data.appointmentDate).toLocaleDateString("vi-VN")} · {data.departmentName} · BS {data.doctorName}
                    </p>
                </div>
                <Link to="/patient/encounters" className="btn btn-outline-primary">Quay lại danh sách</Link>
            </div>

            <Section title="Thông tin chung">
                <dl className="row mb-0">
                    <Field label="Lý do khám" value={data.reason} />
                    <Field label="Trạng thái" value={data.status === "Closed" ? "Đã hoàn tất" : "Đang khám"} />
                    <Field label="Check-in" value={data.checkedInAt && formatDate(data.checkedInAt)} />
                    <Field label="Kết thúc" value={data.closedAt && formatDate(data.closedAt)} />
                </dl>
                {data.referrals.length > 0 && (
                    <div className="mt-3">
                        <h3 className="h6 fw-bold">Chuyển khoa</h3>
                        <ul className="mb-0">
                            {data.referrals.map((referral) => (
                                <li key={`${referral.createdAt}-${referral.toDepartment}`}>
                                    {referral.fromDepartment} → {referral.toDepartment} (BS {referral.toDoctor}): {referral.reason}
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </Section>

            <Section title="Bệnh án và chẩn đoán">
                {record ? (
                    <>
                        <dl className="row mb-3">
                            <Field label="Triệu chứng" value={record.symptoms} />
                            <Field label="Khám lâm sàng" value={record.examination} />
                            <Field label="Kết luận" value={record.conclusion} />
                            <Field label="Hướng điều trị" value={record.treatment} />
                            <Field label="Ghi chú" value={record.note} />
                        </dl>
                        {record.diagnoses.length > 0 ? (
                            <ul className="mb-0">
                                {record.diagnoses.map((diagnosis) => (
                                    <li key={`${diagnosis.code}-${diagnosis.name}`}>
                                        {diagnosis.isPrimary && <strong>[Chính] </strong>}
                                        {diagnosis.code ? `${diagnosis.code} · ` : ""}{diagnosis.name}
                                        {diagnosis.description ? ` — ${diagnosis.description}` : ""}
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="text-secondary mb-0">Chưa có chẩn đoán.</p>
                        )}
                    </>
                ) : (
                    <p className="text-secondary mb-0">Bác sĩ chưa lập bệnh án cho lượt khám này.</p>
                )}
            </Section>

            <Section title="Xét nghiệm và chẩn đoán hình ảnh">
                {data.serviceItems.length === 0 ? (
                    <p className="text-secondary mb-0">Không có chỉ định cận lâm sàng.</p>
                ) : (
                    <div className="table-responsive">
                        <table className="table table-sm align-middle mb-0">
                            <thead>
                                <tr><th>Chỉ định</th><th>Trạng thái</th><th>Kết quả</th><th>Kết luận</th></tr>
                            </thead>
                            <tbody>
                                {data.serviceItems.map((item) => (
                                    <tr key={item.serviceOrderItemId}>
                                        <td>{item.name}<div className="small text-secondary">{item.type === "Lab" ? "Xét nghiệm" : "Hình ảnh"}</div></td>
                                        <td>{ITEM_STATUS[item.status] || item.status}</td>
                                        <td>
                                            {item.result && <div>{item.result} {item.unit}{item.referenceRange ? ` (tham chiếu ${item.referenceRange})` : ""}</div>}
                                            {item.description && <div>{item.description}</div>}
                                            {item.fileUrl && (
                                                item.fileUrl.startsWith("/api/LabResults/items/")
                                                    ? <button className="btn btn-link btn-sm p-0" type="button" onClick={() => downloadResultFile(item.fileUrl, setError)}>Tải ảnh kết quả</button>
                                                    : <a href={item.fileUrl} target="_blank" rel="noreferrer">Xem tệp</a>
                                            )}
                                            {!item.result && !item.description && !item.fileUrl && "—"}
                                        </td>
                                        <td>{item.conclusion || "—"}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </Section>

            <Section title="Đơn thuốc">
                {data.prescriptions.length === 0 ? (
                    <p className="text-secondary mb-0">Không có đơn thuốc.</p>
                ) : (
                    data.prescriptions.map((prescription) => (
                        <div key={prescription.prescriptionId} className="mb-3">
                            <div className="d-flex flex-wrap justify-content-between">
                                <strong>{prescription.prescriptionCode}</strong>
                                <span className="badge text-bg-secondary">
                                    {DISPENSE_STATUS[prescription.dispensationStatus] || prescription.dispensationStatus}
                                </span>
                            </div>
                            <ul className="mb-0">
                                {prescription.items.map((item) => (
                                    <li key={`${prescription.prescriptionId}-${item.medicineName}`}>
                                        {item.medicineName}: {item.quantity} {item.unit}
                                        {item.dosage ? ` · ${item.dosage}` : ""}
                                        {item.frequency ? ` · ${item.frequency}` : ""}
                                        {item.duration ? ` · ${item.duration}` : ""}
                                        {item.instruction ? ` · ${item.instruction}` : ""}
                                        <span className="text-secondary"> (đã cấp {item.quantityDispensed}/{item.quantity})</span>
                                    </li>
                                ))}
                            </ul>
                            {prescription.note && <div className="small text-secondary">Ghi chú: {prescription.note}</div>}
                        </div>
                    ))
                )}
            </Section>

            <Section title="Hóa đơn">
                {data.invoice ? (
                    <dl className="row mb-0">
                        <Field label="Số hóa đơn" value={data.invoice.invoiceNumber} />
                        <Field label="Trạng thái" value={data.invoice.status} />
                        <Field label="Tổng tiền" value={formatMoney(data.invoice.totalAmount)} />
                        <Field label="Đã thanh toán" value={formatMoney(data.invoice.amountPaid)} />
                        <Field label="Còn nợ" value={formatMoney(data.invoice.balanceDue)} />
                    </dl>
                ) : (
                    <p className="text-secondary mb-0">Chưa có hóa đơn.</p>
                )}
            </Section>
        </div>
    );
}