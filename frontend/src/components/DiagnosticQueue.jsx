import { useCallback, useEffect, useState } from "react";
import medicalModuleService from "../services/medicalModuleService";
import { PERMISSIONS, hasPermission } from "../utils/permissions";

const emptyResult = {
    result: "",
    unit: "",
    referenceRange: "",
    description: "",
    conclusion: "",
    fileUrl: "",
    file: null,
};

function DiagnosticQueue({ type, className = "" }) {
    const [tokenAvailable] = useState(() => Boolean(localStorage.getItem("token")));
    const [canProcess] = useState(() => hasPermission(PERMISSIONS.SERVICE_ORDERS_PROCESS));
    const [canEnterResult] = useState(() => hasPermission(PERMISSIONS.SERVICE_ORDERS_RESULTS));
    const [canCancel] = useState(() => hasPermission(PERMISSIONS.SERVICE_ORDERS_CANCEL));
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(tokenAvailable);
    const [error, setError] = useState("");
    const [activeItemId, setActiveItemId] = useState(null);
    const [resultForm, setResultForm] = useState(emptyResult);
    const [savingItemId, setSavingItemId] = useState(null);

    const loadQueue = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const data = await medicalModuleService.getServiceOrderQueue(type);
            setItems(Array.isArray(data) ? data : []);
        } catch (requestError) {
            setError(requestError.message || "Không thể tải hàng đợi.");
        } finally {
            setLoading(false);
        }
    }, [type]);

    useEffect(() => {
        if (!tokenAvailable || !canProcess) return undefined;

        let isCurrent = true;
        medicalModuleService.getServiceOrderQueue(type)
            .then((data) => {
                if (isCurrent) setItems(Array.isArray(data) ? data : []);
            })
            .catch((requestError) => {
                if (isCurrent) setError(requestError.message || "Không thể tải hàng đợi.");
            })
            .finally(() => {
                if (isCurrent) setLoading(false);
            });

        return () => {
            isCurrent = false;
        };
    }, [type, tokenAvailable, canProcess]);

    if (!tokenAvailable || !canProcess) {
        return null;
    }

    const runItemAction = async (item, action) => {
        setError("");
        setSavingItemId(item.serviceOrderItemId);
        try {
            await action(item.serviceOrderItemId);
            await loadQueue();
        } catch (requestError) {
            setError(requestError.message || "Không thể cập nhật order.");
        } finally {
            setSavingItemId(null);
        }
    };

    const handleImageFileChange = (event) => {
        const file = event.target.files?.[0] ?? null;
        if (file && file.size > 10 * 1024 * 1024) {
            setError("Ảnh kết quả không được vượt quá 10 MB.");
            setResultForm((current) => ({ ...current, file: null }));
            event.target.value = "";
            return;
        }
        if (file && !["image/jpeg", "image/png"].includes(file.type)) {
            setError("Chỉ chấp nhận ảnh JPG hoặc PNG.");
            setResultForm((current) => ({ ...current, file: null }));
            event.target.value = "";
            return;
        }
        setError("");
        setResultForm((current) => ({ ...current, file }));
    };

    const saveResult = async (event, item) => {
        event.preventDefault();
        setSavingItemId(item.serviceOrderItemId);
        setError("");
        try {
            const payload = type === "Lab"
                ? {
                    result: resultForm.result || null,
                    unit: resultForm.unit || null,
                    referenceRange: resultForm.referenceRange || null,
                    conclusion: resultForm.conclusion || null,
                    fileUrl: resultForm.fileUrl || null,
                }
                : {
                    description: resultForm.description || null,
                    conclusion: resultForm.conclusion || null,
                    fileUrl: resultForm.fileUrl || null,
                };
            if (type === "Lab" && resultForm.file) {
                await medicalModuleService.uploadLabOrderResult(
                    item.serviceOrderItemId,
                    { ...payload, file: resultForm.file },
                );
            } else if (type === "Imaging" && resultForm.file) {
                await medicalModuleService.uploadImagingOrderResult(
                    item.serviceOrderItemId,
                    { ...payload, file: resultForm.file },
                );
            } else {
                const save = type === "Lab"
                    ? medicalModuleService.enterLabOrderResult
                    : medicalModuleService.enterImagingOrderResult;
                await save(item.serviceOrderItemId, payload);
            }
            setActiveItemId(null);
            setResultForm(emptyResult);
            await loadQueue();
        } catch (requestError) {
            setError(requestError.message || "Không thể lưu kết quả.");
        } finally {
            setSavingItemId(null);
        }
    };

    return (
        <section className={`container my-4 ${className}`.trim()} aria-label="Hàng đợi cận lâm sàng">
            <div className="card shadow-sm">
                <div className="card-header d-flex justify-content-between align-items-center">
                    <h2 className="h5 mb-0">
                        Hàng đợi {type === "Lab" ? "xét nghiệm" : "chẩn đoán hình ảnh"}
                    </h2>
                    {tokenAvailable && (
                        <button className="btn btn-outline-primary btn-sm" onClick={loadQueue} disabled={loading}>
                            Làm mới
                        </button>
                    )}
                </div>
                <div className="card-body">
                    {error && <div className="alert alert-danger py-2">{error}</div>}
                    {loading && <p className="text-muted mb-0">Đang tải hàng đợi...</p>}
                    {!loading && !items.length && !error && (
                        <p className="text-muted mb-0">Không có order đang chờ xử lý.</p>
                    )}
                    {items.map((item) => (
                        <article className="border rounded p-3 mb-3" key={item.serviceOrderItemId}>
                            <div className="d-flex flex-wrap justify-content-between gap-2">
                                <div>
                                    <strong>{item.name}</strong>
                                    <div className="small text-muted">
                                        {item.patientName} · BN{item.patientId} · Encounter #{item.encounterId}
                                    </div>
                                </div>
                                <span className={`badge ${item.status === "Pending" ? "text-bg-warning" : "text-bg-primary"}`}>
                                    {item.status === "Pending" ? "Đang chờ" : "Đang xử lý"}
                                </span>
                            </div>
                            <div className="d-flex flex-wrap gap-2 mt-3">
                                {item.status === "Pending" && (
                                    <button
                                        className="btn btn-outline-primary btn-sm"
                                        disabled={savingItemId === item.serviceOrderItemId}
                                        onClick={() => runItemAction(item, medicalModuleService.startServiceOrderItem)}
                                    >
                                        Bắt đầu xử lý
                                    </button>
                                )}
                                {canEnterResult && (
                                    <button
                                        className="btn btn-primary btn-sm"
                                        disabled={savingItemId === item.serviceOrderItemId}
                                        onClick={() => {
                                            setActiveItemId(item.serviceOrderItemId);
                                            setResultForm(emptyResult);
                                        }}
                                    >
                                        Nhập kết quả
                                    </button>
                                )}
                                {canCancel && (
                                    <button
                                        className="btn btn-outline-danger btn-sm"
                                        disabled={savingItemId === item.serviceOrderItemId}
                                        onClick={() => runItemAction(item, medicalModuleService.cancelServiceOrderItem)}
                                    >
                                        Hủy order
                                    </button>
                                )}
                            </div>
                            {activeItemId === item.serviceOrderItemId && (
                                <form className="row g-2 mt-2" onSubmit={(event) => saveResult(event, item)}>
                                    {type === "Lab" ? (
                                        <>
                                            <div className="col-md-4">
                                                <label className="form-label">Kết quả</label>
                                                <input className="form-control" value={resultForm.result} onChange={(event) => setResultForm({ ...resultForm, result: event.target.value })} />
                                            </div>
                                            <div className="col-md-4">
                                                <label className="form-label">Đơn vị</label>
                                                <input className="form-control" value={resultForm.unit} onChange={(event) => setResultForm({ ...resultForm, unit: event.target.value })} />
                                            </div>
                                            <div className="col-md-4">
                                                <label className="form-label">Khoảng tham chiếu</label>
                                                <input className="form-control" value={resultForm.referenceRange} onChange={(event) => setResultForm({ ...resultForm, referenceRange: event.target.value })} />
                                            </div>
                                        </>
                                    ) : (
                                        <div className="col-12">
                                            <label className="form-label">Mô tả kết quả</label>
                                            <textarea className="form-control" rows="2" value={resultForm.description} onChange={(event) => setResultForm({ ...resultForm, description: event.target.value })} />
                                        </div>
                                    )}
                                    <div className="col-md-6">
                                        <label className="form-label">Kết luận</label>
                                        <textarea className="form-control" rows="2" value={resultForm.conclusion} onChange={(event) => setResultForm({ ...resultForm, conclusion: event.target.value })} />
                                    </div>
                                    <div className="col-md-6">
                                        {type === "Lab" ? (
                                            <>
                                                <label className="form-label">Ảnh xét nghiệm từ máy (JPG/PNG, tối đa 10 MB)</label>
                                                <input
                                                    className="form-control"
                                                    type="file"
                                                    accept="image/jpeg,image/png,.jpg,.jpeg,.png"
                                                    onChange={handleImageFileChange}
                                                />
                                                {resultForm.file && (
                                                    <div className="form-text">{resultForm.file.name}</div>
                                                )}
                                            </>
                                        ) : (
                                            <>
                                                <label className="form-label">Ảnh chụp (JPG/PNG, tối đa 10 MB)</label>
                                                <input
                                                    className="form-control"
                                                    type="file"
                                                    accept="image/jpeg,image/png,.jpg,.jpeg,.png"
                                                    onChange={handleImageFileChange}
                                                />
                                                {resultForm.file && (
                                                    <div className="form-text">{resultForm.file.name}</div>
                                                )}
                                                <label className="form-label mt-2">Hoặc liên kết tệp (nếu có)</label>
                                                <input
                                                    className="form-control"
                                                    type="url"
                                                    value={resultForm.fileUrl}
                                                    onChange={(event) => setResultForm({ ...resultForm, fileUrl: event.target.value })}
                                                />
                                            </>
                                        )}
                                    </div>
                                    <div className="col-12 d-flex gap-2">
                                        <button className="btn btn-success btn-sm" type="submit" disabled={savingItemId === item.serviceOrderItemId}>
                                            Lưu kết quả
                                        </button>
                                        <button className="btn btn-light btn-sm" type="button" onClick={() => setActiveItemId(null)}>
                                            Đóng
                                        </button>
                                    </div>
                                </form>
                            )}
                        </article>
                    ))}
                </div>
            </div>
        </section>
    );
}

export default DiagnosticQueue;
