import { useCallback, useEffect, useState } from "react";
import medicalModuleService from "../services/medicalModuleService";
import api from "../services/api";
import AppSelect from "./AppSelect";

const initialForm = { type: "Lab", name: "" };

function isProtectedResultFile(fileUrl) {
    return fileUrl.startsWith("/api/LabResults/items/") ||
        fileUrl.startsWith("/api/ImagingResults/items/");
}

export default function EncounterServiceOrders({ encounter }) {
    const [items, setItems] = useState([]);
    const [form, setForm] = useState(initialForm);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [replacingImage, setReplacingImage] = useState(false);
    const [replacementFile, setReplacementFile] = useState(null);
    const [error, setError] = useState("");
    const [expandedItemId, setExpandedItemId] = useState(null);
    const [imagePreview, setImagePreview] = useState({
        itemId: null,
        url: "",
        loading: false,
        error: "",
    });

    useEffect(() => {
        const previewUrl = imagePreview.url;
        return () => {
            if (previewUrl) URL.revokeObjectURL(previewUrl);
        };
    }, [imagePreview.url]);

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

    const openResultFile = async (item) => {
        if (!isProtectedResultFile(item.fileUrl)) {
            window.open(item.fileUrl, "_blank", "noopener,noreferrer");
            return;
        }

        setImagePreview({
            itemId: item.serviceOrderItemId,
            url: "",
            loading: true,
            error: "",
        });
        try {
            const { data } = await api.get(item.fileUrl.slice("/api".length), {
                responseType: "blob",
            });
            if (!data.type.startsWith("image/")) {
                throw new Error("Tệp kết quả không phải định dạng ảnh.");
            }
            setImagePreview({
                itemId: item.serviceOrderItemId,
                url: URL.createObjectURL(data),
                loading: false,
                error: "",
            });
        } catch (requestError) {
            const status = requestError.response?.status;
            const message = status === 401
                ? "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại."
                : status === 403
                    ? "Bạn không có quyền xem ảnh kết quả này."
                    : status === 404
                        ? "Không tìm thấy ảnh trên máy chủ. Hãy yêu cầu kỹ thuật viên tải ảnh lên lại."
                        : requestError.message || "Không thể tải ảnh kết quả.";
            setImagePreview({
                itemId: item.serviceOrderItemId,
                url: "",
                loading: false,
                error: message,
            });
        }
    };

    const replaceImagingFile = async (item) => {
        if (!replacementFile) {
            setError("Vui lòng chọn ảnh cần tải lên.");
            return;
        }

        setError("");
        setReplacingImage(true);
        try {
            await medicalModuleService.uploadImagingOrderResult(
                item.serviceOrderItemId,
                { file: replacementFile },
            );
            setReplacementFile(null);
            setImagePreview({ itemId: null, url: "", loading: false, error: "" });
            await loadItems();
        } catch (requestError) {
            setError(requestError.message || "Không thể cập nhật ảnh kết quả.");
        } finally {
            setReplacingImage(false);
        }
    };

    const handleReplacementFileChange = (event) => {
        const file = event.target.files?.[0] ?? null;
        if (file && file.size > 10 * 1024 * 1024) {
            setError("Ảnh kết quả không được vượt quá 10 MB.");
            setReplacementFile(null);
            event.target.value = "";
            return;
        }
        if (file && !["image/jpeg", "image/png"].includes(file.type)) {
            setError("Chỉ chấp nhận ảnh JPG hoặc PNG.");
            setReplacementFile(null);
            event.target.value = "";
            return;
        }
        setError("");
        setReplacementFile(file);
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
                                        <button
                                            type="button"
                                            className="btn btn-link fw-bold text-body text-start text-decoration-none p-0"
                                            aria-expanded={expandedItemId === item.serviceOrderItemId}
                                            aria-controls={`service-order-result-${item.serviceOrderItemId}`}
                                            aria-label={`${expandedItemId === item.serviceOrderItemId ? "Ẩn" : "Xem"} chi tiết ${item.name}`}
                                            onClick={() => {
                                                if (expandedItemId === item.serviceOrderItemId) {
                                                    setExpandedItemId(null);
                                                    return;
                                                }
                                                setExpandedItemId(item.serviceOrderItemId);
                                                void loadItems();
                                            }}
                                        >
                                            {item.name}
                                        </button>
                                        <div className="small text-secondary">
                                            {item.type === "Lab" ? "Xét nghiệm" : "Chẩn đoán hình ảnh"}
                                            {item.resultSummary ? ` · Kết quả: ${item.resultSummary}` : ""}
                                            {item.conclusion ? ` · Kết luận: ${item.conclusion}` : ""}
                                        </div>
                                    </div>
                                    <div className="d-flex align-items-center gap-2">
                                        <span className="badge text-bg-light">{item.status}</span>
                                        <button
                                            type="button"
                                            className="btn btn-outline-primary btn-sm"
                                            aria-expanded={expandedItemId === item.serviceOrderItemId}
                                            aria-controls={`service-order-result-${item.serviceOrderItemId}`}
                                            onClick={() => {
                                                if (expandedItemId === item.serviceOrderItemId) {
                                                    setExpandedItemId(null);
                                                    return;
                                                }
                                                setExpandedItemId(item.serviceOrderItemId);
                                                void loadItems();
                                            }}
                                        >
                                            {expandedItemId === item.serviceOrderItemId
                                                ? "Ẩn kết quả"
                                                : "Xem kết quả"}
                                        </button>
                                    </div>
                                </div>
                                {expandedItemId === item.serviceOrderItemId && (
                                    <div
                                        id={`service-order-result-${item.serviceOrderItemId}`}
                                        className="mt-2 border-top pt-2"
                                    >
                                        {item.status === "Completed" ? (
                                            <>
                                                <dl className="row mb-0">
                                                    {(item.resultSummary || item.unit || item.referenceRange) && (
                                                        <>
                                                            <dt className="col-sm-3">
                                                                {item.type === "Lab" ? "Kết quả" : "Mô tả"}
                                                            </dt>
                                                            <dd className="col-sm-9">
                                                                {item.resultSummary}
                                                                {item.unit ? ` ${item.unit}` : ""}
                                                                {item.referenceRange ? ` (tham chiếu ${item.referenceRange})` : ""}
                                                            </dd>
                                                        </>
                                                    )}
                                                    {item.conclusion && (
                                                        <>
                                                            <dt className="col-sm-3">Kết luận</dt>
                                                            <dd className="col-sm-9">{item.conclusion}</dd>
                                                        </>
                                                    )}
                                                    {item.resultDate && (
                                                        <>
                                                            <dt className="col-sm-3">Thời gian</dt>
                                                            <dd className="col-sm-9">
                                                                {new Date(item.resultDate).toLocaleString("vi-VN")}
                                                            </dd>
                                                        </>
                                                    )}
                                                    {item.fileUrl && (
                                                        <>
                                                            <dt className="col-sm-3">Tệp kết quả</dt>
                                                            <dd className="col-sm-9">
                                                                {isProtectedResultFile(item.fileUrl) ? (
                                                                    <button
                                                                        type="button"
                                                                        className="btn btn-link btn-sm p-0"
                                                                        onClick={() => void openResultFile(item)}
                                                                        disabled={imagePreview.loading && imagePreview.itemId === item.serviceOrderItemId}
                                                                    >
                                                                        {imagePreview.loading && imagePreview.itemId === item.serviceOrderItemId
                                                                            ? "Đang tải ảnh..."
                                                                            : "Xem ảnh"}
                                                                    </button>
                                                                ) : (
                                                                    <a href={item.fileUrl} target="_blank" rel="noreferrer">
                                                                        Mở liên kết tệp
                                                                    </a>
                                                                )}
                                                                {imagePreview.itemId === item.serviceOrderItemId && imagePreview.error && (
                                                                    <div className="text-danger small mt-1">
                                                                        {imagePreview.error}
                                                                    </div>
                                                                )}
                                                                {imagePreview.itemId === item.serviceOrderItemId && imagePreview.url && (
                                                                    <img
                                                                        src={imagePreview.url}
                                                                        alt={`Kết quả chẩn đoán ${item.name}`}
                                                                        className="img-fluid border rounded d-block mt-2"
                                                                        style={{ maxHeight: 480, objectFit: "contain" }}
                                                                    />
                                                                )}
                                                            </dd>
                                                        </>
                                                    )}
                                                    {!item.resultSummary && !item.unit && !item.referenceRange &&
                                                        !item.conclusion && !item.resultDate && !item.fileUrl && (
                                                            <dd className="col-12 mb-0">
                                                                Chưa có thông tin kết quả được lưu.
                                                            </dd>
                                                        )}
                                                </dl>
                                            {item.type === "Imaging" && (
                                                <div className="mt-3">
                                                    <label
                                                        className="form-label"
                                                        htmlFor={`replace-imaging-${item.serviceOrderItemId}`}
                                                    >
                                                        Ảnh không mở được? Chọn ảnh mới để cập nhật
                                                    </label>
                                                    <div className="d-flex flex-wrap gap-2">
                                                        <input
                                                            id={`replace-imaging-${item.serviceOrderItemId}`}
                                                            className="form-control"
                                                            type="file"
                                                            accept="image/jpeg,image/png,.jpg,.jpeg,.png"
                                                            onChange={handleReplacementFileChange}
                                                            disabled={replacingImage}
                                                        />
                                                        <button
                                                            type="button"
                                                            className="btn btn-outline-primary"
                                                            onClick={() => void replaceImagingFile(item)}
                                                            disabled={!replacementFile || replacingImage}
                                                        >
                                                            {replacingImage ? "Đang tải..." : "Cập nhật ảnh"}
                                                        </button>
                                                    </div>
                                                    {replacementFile && (
                                                        <div className="form-text">{replacementFile.name}</div>
                                                    )}
                                                </div>
                                            )}
                                            </>
                                        ) : (
                                            <p className="small text-secondary mb-0">
                                                Chưa có kết quả. Kết quả sẽ hiển thị sau khi kỹ thuật viên hoàn tất.
                                            </p>
                                        )}
                                    </div>
                                )}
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
                            <AppSelect
                                id="service-order-type"
                                value={form.type}
                                onChange={(event) => setForm({ ...form, type: event.target.value })}
                            >
                                <option value="Lab">Xét nghiệm</option>
                                <option value="Imaging">Chẩn đoán hình ảnh</option>
                            </AppSelect>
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
