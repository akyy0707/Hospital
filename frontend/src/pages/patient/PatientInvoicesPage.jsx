import { useEffect, useState } from "react";
import billingService from "../../services/billingService";
import { formatDate, formatMoney } from "../../utils/format";

const STATUS_LABEL = {
    Unpaid: "Chưa thanh toán",
    PartiallyPaid: "Thanh toán một phần",
    Paid: "Đã thanh toán",
    PartiallyRefunded: "Hoàn tiền một phần",
    Refunded: "Đã hoàn tiền",
};

export default function PatientInvoicesPage() {
    const [invoices, setInvoices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        billingService.getMyInvoices()
            .then((data) => setInvoices(Array.isArray(data) ? data : []))
            .catch((err) => setError(err?.response?.data?.message || "Không thể tải hóa đơn."))
            .finally(() => setLoading(false));
    }, []);

    return (
        <div className="container py-4">
            <h1 className="h3 fw-bold mb-1">Hóa đơn của tôi</h1>
            <p className="text-secondary">Các hóa đơn khám bệnh và thuốc đã được lập.</p>
            {error && <div className="alert alert-danger">{error}</div>}
            {loading ? (
                <div className="text-center py-5"><div className="spinner-border text-primary" role="status" /></div>
            ) : invoices.length === 0 ? (
                <p className="text-secondary">Bạn chưa có hóa đơn nào.</p>
            ) : (
                invoices.map((invoice) => (
                    <section key={invoice.invoiceId} className="card border-0 shadow-sm mb-3">
                        <div className="card-body">
                            <div className="d-flex flex-wrap justify-content-between gap-2">
                                <div>
                                    <h2 className="h6 fw-bold mb-1">{invoice.invoiceNumber}</h2>
                                    <small className="text-secondary">{formatDate(invoice.createdAt)}</small>
                                </div>
                                <span className="badge text-bg-secondary align-self-start">
                                    {STATUS_LABEL[invoice.status] || invoice.status}
                                </span>
                            </div>
                            <div className="table-responsive mt-3">
                                <table className="table table-sm mb-2">
                                    <thead><tr><th>Khoản mục</th><th className="text-end">SL</th><th className="text-end">Đơn giá</th><th className="text-end">Thành tiền</th></tr></thead>
                                    <tbody>
                                        {invoice.items.map((item) => (
                                            <tr key={item.invoiceItemId}>
                                                <td>{item.description}</td>
                                                <td className="text-end">{item.quantity}</td>
                                                <td className="text-end">{formatMoney(item.unitPrice)}</td>
                                                <td className="text-end">{formatMoney(item.lineTotal)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                            <dl className="row mb-0 small">
                                <dt className="col-6 col-md-3">Tổng tiền</dt><dd className="col-6 col-md-3">{formatMoney(invoice.totalAmount)}</dd>
                                <dt className="col-6 col-md-3">Đã thanh toán</dt><dd className="col-6 col-md-3">{formatMoney(invoice.amountPaid)}</dd>
                                <dt className="col-6 col-md-3">Đã hoàn</dt><dd className="col-6 col-md-3">{formatMoney(invoice.amountRefunded)}</dd>
                                <dt className="col-6 col-md-3">Còn nợ</dt><dd className="col-6 col-md-3 fw-bold">{formatMoney(invoice.balanceDue)}</dd>
                            </dl>
                        </div>
                    </section>
                ))
            )}
        </div>
    );
}