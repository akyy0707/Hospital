import { useCallback, useEffect, useState } from "react";
import departmentService from "../../services/departmentService";
import serviceService from "../../services/serviceService";

const emptyForm = {
    departmentId: "",
    serviceName: "",
    description: "",
    price: "",
    durationMinutes: "",
    isActive: true,
};

function serviceToForm(service) {
    if (!service) return emptyForm;
    return {
        departmentId: String(service.departmentId),
        serviceName: service.serviceName || "",
        description: service.description || "",
        price: String(service.price ?? ""),
        durationMinutes: service.durationMinutes == null ? "" : String(service.durationMinutes),
        isActive: service.isActive,
    };
}

function formatPrice(price) {
    return new Intl.NumberFormat("vi-VN", {
        style: "currency",
        currency: "VND",
        maximumFractionDigits: 0,
    }).format(price);
}

export default function ServiceCatalogPage() {
    const [services, setServices] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [editingService, setEditingService] = useState(null);
    const [form, setForm] = useState(emptyForm);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const loadCatalog = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const [serviceData, departmentData] = await Promise.all([
                serviceService.getAllForManagement(),
                departmentService.getAll(),
            ]);
            setServices(Array.isArray(serviceData) ? serviceData : []);
            setDepartments(Array.isArray(departmentData) ? departmentData : []);
        } catch (err) {
            console.error(err);
            setError(err.response?.data?.message || "Không thể tải danh mục dịch vụ.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const run = async () => {
            await loadCatalog();
        };
        run();
    }, [loadCatalog]);

    const startEditing = (service) => {
        setEditingService(service);
        setForm(serviceToForm(service));
        setNotice("");
    };

    const cancelEditing = () => {
        setEditingService(null);
        setForm(emptyForm);
    };

    const handleChange = (event) => {
        const { name, value, checked, type } = event.target;
        setForm((current) => ({
            ...current,
            [name]: type === "checkbox" ? checked : value,
        }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setSaving(true);
        setError("");
        setNotice("");
        const payload = {
            departmentId: Number(form.departmentId),
            serviceName: form.serviceName.trim(),
            description: form.description.trim() || null,
            price: Number(form.price),
            durationMinutes: form.durationMinutes ? Number(form.durationMinutes) : null,
            ...(editingService ? { isActive: form.isActive } : {}),
        };

        try {
            if (editingService) {
                await serviceService.update(editingService.serviceId, payload);
            } else {
                await serviceService.create(payload);
            }
            cancelEditing();
            setNotice(editingService ? "Đã cập nhật dịch vụ." : "Đã thêm dịch vụ.");
            await loadCatalog();
        } catch (err) {
            console.error(err);
            setError(err.response?.data?.message || "Không thể lưu dịch vụ.");
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (service) => {
        if (!window.confirm(
            `Ngừng cung cấp dịch vụ "${service.serviceName}"? Lịch sử khám đã phát sinh sẽ được giữ nguyên.`
        )) return;

        setError("");
        setNotice("");
        try {
            await serviceService.delete(service.serviceId);
            if (editingService?.serviceId === service.serviceId) cancelEditing();
            setNotice("Đã ngừng cung cấp dịch vụ.");
            await loadCatalog();
        } catch (err) {
            console.error(err);
            setError(err.response?.data?.message || "Không thể ngừng dịch vụ.");
        }
    };

    return (
        <section>
            <header className="mb-4">
                <h1 className="h3 fw-bold mb-1">Quản lý dịch vụ khám</h1>
                <p className="text-muted mb-0">
                    Thêm, chỉnh sửa hoặc ngừng cung cấp dịch vụ theo chuyên khoa.
                </p>
            </header>

            {error && (
                <div className="alert alert-danger d-flex justify-content-between align-items-center gap-3" role="alert">
                    <span>{error}</span>
                    <button type="button" className="btn btn-sm btn-outline-danger" onClick={loadCatalog}>
                        Thử lại
                    </button>
                </div>
            )}
            {notice && <div className="alert alert-success" role="status">{notice}</div>}

            <div className="card border-0 shadow-sm mb-4">
                <div className="card-header bg-white py-3">
                    <h2 className="h5 mb-0">
                        {editingService ? "Sửa dịch vụ" : "Thêm dịch vụ khám"}
                    </h2>
                </div>
                <div className="card-body">
                    <form onSubmit={handleSubmit}>
                        <div className="row g-3">
                            <div className="col-md-6">
                                <label className="form-label" htmlFor="serviceName">Tên dịch vụ</label>
                                <input
                                    id="serviceName"
                                    name="serviceName"
                                    className="form-control"
                                    maxLength="200"
                                    value={form.serviceName}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                            <div className="col-md-6">
                                <label className="form-label" htmlFor="departmentId">Chuyên khoa</label>
                                <select
                                    id="departmentId"
                                    name="departmentId"
                                    className="form-select"
                                    value={form.departmentId}
                                    onChange={handleChange}
                                    required
                                >
                                    <option value="">Chọn chuyên khoa</option>
                                    {departments.map((department) => (
                                        <option key={department.departmentId} value={department.departmentId}>
                                            {department.departmentName}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="col-md-6">
                                <label className="form-label" htmlFor="servicePrice">Giá (VND)</label>
                                <input
                                    id="servicePrice"
                                    name="price"
                                    type="number"
                                    className="form-control"
                                    min="0"
                                    step="1000"
                                    value={form.price}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                            <div className="col-md-6">
                                <label className="form-label" htmlFor="durationMinutes">Thời lượng (phút)</label>
                                <input
                                    id="durationMinutes"
                                    name="durationMinutes"
                                    type="number"
                                    className="form-control"
                                    min="1"
                                    max="1440"
                                    value={form.durationMinutes}
                                    onChange={handleChange}
                                />
                            </div>
                            <div className="col-12">
                                <label className="form-label" htmlFor="serviceDescription">Mô tả</label>
                                <textarea
                                    id="serviceDescription"
                                    name="description"
                                    className="form-control"
                                    rows="3"
                                    maxLength="1000"
                                    value={form.description}
                                    onChange={handleChange}
                                />
                            </div>
                            {editingService && (
                                <div className="col-12">
                                    <div className="form-check">
                                        <input
                                            id="serviceIsActive"
                                            name="isActive"
                                            type="checkbox"
                                            className="form-check-input"
                                            checked={form.isActive}
                                            onChange={handleChange}
                                        />
                                        <label className="form-check-label" htmlFor="serviceIsActive">
                                            Đang cung cấp
                                        </label>
                                    </div>
                                </div>
                            )}
                            <div className="col-12">
                                <button className="btn btn-primary me-2" disabled={saving || departments.length === 0}>
                                    {saving ? "Đang lưu..." : editingService ? "Cập nhật" : "Thêm dịch vụ"}
                                </button>
                                {editingService && (
                                    <button type="button" className="btn btn-outline-secondary" onClick={cancelEditing}>
                                        Hủy sửa
                                    </button>
                                )}
                                {departments.length === 0 && (
                                    <span className="text-muted ms-2">Cần tạo chuyên khoa trước khi thêm dịch vụ.</span>
                                )}
                            </div>
                        </div>
                    </form>
                </div>
            </div>

            <div className="card border-0 shadow-sm">
                <div className="table-responsive">
                    <table className="table table-hover align-middle mb-0">
                        <thead className="table-light">
                            <tr>
                                <th className="px-3">Dịch vụ</th>
                                <th>Chuyên khoa</th>
                                <th>Giá</th>
                                <th>Thời lượng</th>
                                <th>Trạng thái</th>
                                <th className="text-end px-3">Thao tác</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr><td colSpan="6" className="text-center py-4">Đang tải...</td></tr>
                            ) : services.length === 0 ? (
                                <tr><td colSpan="6" className="text-center py-4 text-muted">Chưa có dịch vụ.</td></tr>
                            ) : services.map((service) => (
                                <tr key={service.serviceId}>
                                    <td className="px-3">
                                        <div className="fw-semibold">{service.serviceName}</div>
                                        <small className="text-muted">{service.description}</small>
                                    </td>
                                    <td>{service.departmentName}</td>
                                    <td>{formatPrice(service.price)}</td>
                                    <td>{service.durationMinutes ? `${service.durationMinutes} phút` : "—"}</td>
                                    <td>
                                        <span className={`badge ${service.isActive ? "text-bg-success" : "text-bg-secondary"}`}>
                                            {service.isActive ? "Đang cung cấp" : "Đã ngừng"}
                                        </span>
                                    </td>
                                    <td className="text-end px-3">
                                        <div className="btn-group btn-group-sm">
                                            <button className="btn btn-outline-primary" onClick={() => startEditing(service)}>
                                                Sửa
                                            </button>
                                            {service.isActive && (
                                                <button className="btn btn-outline-danger" onClick={() => handleDelete(service)}>
                                                    Xóa
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </section>
    );
}
