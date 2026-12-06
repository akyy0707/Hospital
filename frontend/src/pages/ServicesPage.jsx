import { useEffect, useState } from "react";
import serviceService from "../services/serviceService";

const formatPrice = (price) =>
    new Intl.NumberFormat("vi-VN", {
        style: "currency",
        currency: "VND",
        maximumFractionDigits: 0,
    }).format(price);

export default function ServicesPage() {
    const [services, setServices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;
        serviceService.getAll()
            .then((data) => {
                if (active) setServices(Array.isArray(data) ? data : []);
            })
            .catch((err) => {
                console.error(err);
                if (active) setError("Không thể tải danh sách dịch vụ khám.");
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, []);

    return (
        <section className="container py-5">
            <header className="mb-4">
                <h1 className="fw-bold mb-2">Dịch vụ khám</h1>
                <p className="text-muted mb-0">
                    Danh sách dịch vụ đang được bệnh viện cung cấp.
                </p>
            </header>

            {error && <div className="alert alert-danger" role="alert">{error}</div>}
            {loading ? (
                <div className="text-center py-5">
                    <div className="spinner-border text-primary" role="status" />
                </div>
            ) : !error && services.length === 0 ? (
                <div className="alert alert-info">Hiện chưa có dịch vụ khám.</div>
            ) : (
                <div className="row g-3">
                    {services.map((service) => (
                        <div className="col-md-6 col-xl-4" key={service.serviceId}>
                            <article className="card h-100 border-0 shadow-sm">
                                <div className="card-body">
                                    <div className="small text-primary fw-semibold mb-2">
                                        {service.departmentName}
                                    </div>
                                    <h2 className="h5 fw-bold">{service.serviceName}</h2>
                                    <p className="text-muted">
                                        {service.description || "Chưa có mô tả."}
                                    </p>
                                    <div className="d-flex justify-content-between align-items-center gap-2">
                                        <strong>{formatPrice(service.price)}</strong>
                                        {service.durationMinutes && (
                                            <span className="text-muted small">
                                                {service.durationMinutes} phút
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </article>
                        </div>
                    ))}
                </div>
            )}
        </section>
    );
}
