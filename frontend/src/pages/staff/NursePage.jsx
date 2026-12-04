import { useCallback, useEffect, useState } from "react";
import appointmentService from "../../services/appointmentService";
import medicalModuleService from "../../services/medicalModuleService";
import PageTabs from "../../components/PageTabs";
import StaffSchedulesPage from "./StaffSchedulesPage";

const ITEM_STATUS = {
    Pending: "Đang chờ",
    InProgress: "Đang xử lý",
    Completed: "Hoàn tất",
    Cancelled: "Đã huỷ",
};

function EncounterRow({ encounter }) {
    const [open, setOpen] = useState(false);
    const [items, setItems] = useState(null);
    const [busyId, setBusyId] = useState(null);
    const [error, setError] = useState("");

    const loadItems = useCallback(async () => {
        try {
            const data = await medicalModuleService.getServiceOrdersByEncounter(encounter.encounterId);
            setItems(Array.isArray(data) ? data : []);
        } catch (err) {
            setError(err.message || "Không thể tải chỉ định.");
        }
    }, [encounter.encounterId]);

    const toggle = async () => {
        const next = !open;
        setOpen(next);
        if (next && items === null) await loadItems();
    };

    const start = async (itemId) => {
        setBusyId(itemId);
        setError("");
        try {
            await medicalModuleService.startServiceOrderItem(itemId);
            await loadItems();
        } catch (err) {
            setError(err.message || "Không thể bắt đầu chỉ định.");
        } finally {
            setBusyId(null);
        }
    };

    return (
        <article className="border rounded p-3 mb-3 bg-white">
            <div className="d-flex flex-wrap justify-content-between gap-2">
                <div>
                    <strong>{encounter.patientName}</strong>
                    <div className="small text-secondary">
                        {encounter.appointmentCode} · {encounter.departmentName} · BS {encounter.doctorName}
                    </div>
                    <div className="small text-secondary">
                        Check-in: {encounter.checkedInAt ? new Date(encounter.checkedInAt).toLocaleTimeString("vi-VN") : "—"}
                    </div>
                </div>
                <button type="button" className="btn btn-sm btn-outline-primary align-self-start" onClick={toggle}>
                    {open ? "Ẩn chỉ định" : "Xem chỉ định"}
                </button>
            </div>
            {open && (
                <div className="mt-3">
                    {error && <div className="alert alert-danger py-2">{error}</div>}
                    {items === null ? (
                        <p className="text-secondary mb-0">Đang tải...</p>
                    ) : items.length === 0 ? (
                        <p className="text-secondary mb-0">Chưa có chỉ định cận lâm sàng.</p>
                    ) : (
                        <ul className="list-group">
                            {items.map((item) => (
                                <li key={item.serviceOrderItemId} className="list-group-item d-flex justify-content-between align-items-center">
                                    <span>{item.name} <small className="text-secondary">({item.type})</small></span>
                                    <span className="d-flex align-items-center gap-2">
                                        <span className="badge text-bg-secondary">{ITEM_STATUS[item.status] || item.status}</span>
                                        {item.status === "Pending" && (
                                            <button
                                                type="button"
                                                className="btn btn-sm btn-primary"
                                                disabled={busyId === item.serviceOrderItemId}
                                                onClick={() => start(item.serviceOrderItemId)}
                                            >
                                                Bắt đầu
                                            </button>
                                        )}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            )}
        </article>
    );
}

function NurseQueueTab() {
    const [encounters, setEncounters] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let current = true;
        appointmentService
            .getEncounterQueue()
            .then((data) => {
                if (current) setEncounters(Array.isArray(data) ? data : []);
            })
            .catch((err) => {
                if (current) setError(err.response?.data?.message || "Không thể tải hàng đợi.");
            })
            .finally(() => {
                if (current) setLoading(false);
            });
        return () => {
            current = false;
        };
    }, []);

    return (
        <div className="container py-4">
            {error && <div className="alert alert-danger">{error}</div>}
            {loading ? (
                <div className="text-center py-5"><div className="spinner-border text-primary" role="status" /></div>
            ) : encounters.length === 0 ? (
                <p className="text-secondary">Hiện không có bệnh nhân nào đang chờ.</p>
            ) : (
                encounters.map((encounter) => (
                    <EncounterRow key={encounter.encounterId} encounter={encounter} />
                ))
            )}
        </div>
    );
}

export default function NursePage() {
    return (
        <div className="container py-4">
            <div className="mb-4">
                <h1 className="h3 fw-bold mb-1">Khu vực điều dưỡng</h1>
                <p className="text-secondary mb-0">Hàng đợi bệnh nhân, đăng ký lịch trực và xem khu vực được phân công.</p>
            </div>
            <PageTabs
                ariaLabel="Chức năng điều dưỡng"
                tabs={[
                    { key: "queue", label: "Hàng đợi", render: () => <NurseQueueTab /> },
                    { key: "schedules", label: "Lịch trực", render: () => <StaffSchedulesPage /> },
                ]}
            />
        </div>
    );
}