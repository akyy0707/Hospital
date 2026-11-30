import { useCallback, useEffect, useState } from "react";
import medicalModuleService from "../services/medicalModuleService";

const initialForm = { type: "Lab", name: "" };

export default function EncounterServiceOrders({ encounter }) {
    const [items, setItems] = useState([]);
    const [form, setForm] = useState(initialForm);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const loadItems = useCallback(async () => {
        setError("");
        try {
            const data = await medicalModuleService.getServiceOrdersByEncounter(
                encounter.encounterId,
            );
            setItems(Array.isArray(data) ? data : []);
        } catch (requestError) {
            setError(requestError.message || "Không thể tải chỉ định.");
        } finally {
            setLoading(false);
        }
    }, [encounter.encounterId]);

    useEffect(() => {
        let isCurrent = true;
        medicalModuleService.getServiceOrdersByEncounter(encounter.encounterId)
            .then((data) => {
                if (isCurrent) setItems(Array.isArray(data) ? data : []);
            })
            .catch((requestError) => {
                if (isCurrent) {
                    setError(requestError.message || "Không thể tải chỉ định.");
                }
            })
            .finally(() => {
                if (isCurrent) setLoading(false);
            });

        return () => {
            isCurrent = false;
        };
    }, [encounter.encounterId]);

    const createOrder = async (event) => {
        event.preventDefault();
        setError("");
        setSaving(true);
        try {
            await medicalModuleService.createServiceOrder({
                encounterId: encounter.encounterId,
                items: [{ type: form.type, name: form.name.trim() }],
            });
            setForm(initialForm);
            await loadItems();
        } catch (requestError) {
            setError(requestError.message || "Không thể tạo chỉ định.");
        } finally {
            setSaving(false);
        }
    };

    return (
        <section className="card border-0 shadow-sm mb-4" aria-labelledby="encounter-orders-heading">
            <div className="card-body p-4">
                <div className="d-flex justify-content-between align-items-center gap-2 mb-3">
                    <h2 id="encounter-orders-heading" className="h5 fw-bold mb-0">
                        Chỉ định xét nghiệm và chẩn đoán hình ảnh
                    </h2>
                    <button className="btn btn-outline-primary btn-sm" onClick={loadItems} disabled={loading}>
                        Làm mới
                    </button>
                </div>

                {error && <div className="alert alert-danger py-2">{error}</div>}
                {loading ? (
                    <p className="text-secondary">Đang tải chỉ định...</p>
                ) : items.length ? (
                    <div className="list-group mb-3">
                        {items.map((item) => (
                            <div className="list-group-item" key={item.serviceOrderItemId}>
                                <div className="d-flex flex-wrap justify-content-between gap-2">
                                    <div>
                                        <strong>{item.name}</strong>
                                        <div className="small text-secondary">
                                            {item.type === "Lab" ? "Xét nghiệm" : "Chẩn đoán hình ảnh"}
                                            {item.resultSummary ? ` · Kết quả: ${item.resultSummary}` : ""}
                                            {item.conclusion ? ` · Kết luận: ${item.conclusion}` : ""}
                                        </div>
                                    </div>
                                    <span className="badge text-bg-light">{item.status}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="text-secondary">Chưa có chỉ định trong lượt khám này.</p>
                )}

                {encounter.status === "Open" && (
                    <form className="row g-2" onSubmit={createOrder}>
                        <div className="col-md-3">
                            <label className="form-label" htmlFor="service-order-type">Loại chỉ định</label>
                            <select
                                id="service-order-type"
                                className="form-select"
                                value={form.type}
                                onChange={(event) => setForm({ ...form, type: event.target.value })}
                            >
                                <option value="Lab">Xét nghiệm</option>
                                <option value="Imaging">Chẩn đoán hình ảnh</option>
                            </select>
                        </div>
                        <div className="col-md-7">
                            <label className="form-label" htmlFor="service-order-name">Tên dịch vụ</label>
                            <input
                                id="service-order-name"
                                className="form-control"
                                maxLength={form.type === "Imaging" ? 50 : 200}
                                required
                                value={form.name}
                                onChange={(event) => setForm({ ...form, name: event.target.value })}
                            />
                        </div>
                        <div className="col-md-2 d-flex align-items-end">
                            <button className="btn btn-primary w-100" type="submit" disabled={saving}>
                                {saving ? "Đang lưu..." : "Tạo chỉ định"}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </section>
    );
}
