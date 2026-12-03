import { useCallback, useEffect, useState } from "react";
import { CircleDollarSign, FileText, RotateCcw, Wallet } from "lucide-react";
import departmentHeadService from "../../services/departmentHeadService";
import billingService from "../../services/billingService";
import AppSelect from "../../components/AppSelect";

const formatMoney = (value) =>
    new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 })
        .format(value || 0);

const METHOD_LABEL = { CASH: "Tiền mặt", BANK_TRANSFER: "Chuyển khoản", CARD: "Thẻ" };
const STATUS_LABEL = {
    Unpaid: "Chưa thanh toán",
    PartiallyPaid: "Thanh toán một phần",
    Paid: "Đã thanh toán",
    PartiallyRefunded: "Hoàn một phần",
    Refunded: "Đã hoàn tiền",
};

const toInputDate = (date) => date.toLocaleDateString("sv-SE");

function firstDayOfMonth() {
    const now = new Date();
    return toInputDate(new Date(now.getFullYear(), now.getMonth(), 1));
}

/** Trang kế toán trưởng: báo cáo doanh thu và tra cứu hóa đơn (chỉ xem). */
export default function AccountingPage() {
    const [from, setFrom] = useState(firstDayOfMonth);
    const [to, setTo] = useState(() => toInputDate(new Date()));
    const [report, setReport] = useState(null);
    const [invoices, setInvoices] = useState([]);
    const [statusFilter, setStatusFilter] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const load = useCallback(async (rangeFrom, rangeTo) => {
        setLoading(true);
        setError("");
        try {
            const [reportData, invoiceData] = await Promise.all([
                departmentHeadService.getRevenueReport(rangeFrom, rangeTo),
                billingService.getInvoices(),
            ]);
            setReport(reportData);
            setInvoices(Array.isArray(invoiceData) ? invoiceData : []);
        } catch (err) {
            setError(err?.response?.data?.message || "Không tải được báo cáo.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const run = async () => {
            await load(firstDayOfMonth(), toInputDate(new Date()));
        };
        run();
    }, [load]);

    const submit = (event) => {
        event.preventDefault();
        load(from, to);
    };

    const visibleInvoices = invoices.filter((invoice) => {
        const day = toInputDate(new Date(invoice.createdAt));
        return day >= from && day <= to && (!statusFilter || invoice.status === statusFilter);
    });
    const maxDay = Math.max(1, ...(report?.byDay || []).map((d) => d.collected));

    return (
        <div className="container py-4">
            <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
                <div>
                    <h1 className="h3 fw-bold mb-1">Kế toán</h1>
                    <p className="text-secondary mb-0">Doanh thu, hoàn tiền và công nợ theo kỳ. Số liệu lấy từ sổ giao dịch thanh toán.</p>
                </div>
                <form className="d-flex flex-wrap align-items-end gap-2" onSubmit={submit}>
                    <label className="form-label mb-0 small">
                        Từ ngày
                        <input type="date" className="form-control" value={from} max={to} onChange={(e) => setFrom(e.target.value)} required />
                    </label>
                    <label className="form-label mb-0 small">
                        Đến ngày
                        <input type="date" className="form-control" value={to} min={from} onChange={(e) => setTo(e.target.value)} required />
                    </label>
                    <button type="submit" className="btn btn-primary" disabled={loading}>Xem báo cáo</button>
                </form>
            </div>

            {error && <div className="alert alert-danger">{error}</div>}

            {loading && !report ? (
                <div className="text-center py-5"><div className="spinner-border text-primary" role="status" /></div>
            ) : report && (
                <>
                    <div className="row g-3 mb-4">
                        {[
                            { label: "Tiền thu", value: report.totalCollected, icon: Wallet, tone: "success" },
                            { label: "Hoàn tiền", value: report.totalRefunded, icon: RotateCcw, tone: "danger" },
                            { label: "Doanh thu thuần", value: report.netRevenue, icon: CircleDollarSign, tone: "primary" },
                            { label: "Còn phải thu", value: report.outstanding, icon: FileText, tone: "warning" },
                        ].map(({ label, value, icon: Icon, tone }) => (
                            <div className="col-6 col-lg-3" key={label}>
                                <div className="card border-0 shadow-sm h-100">
                                    <div className="card-body d-flex align-items-center gap-3">
                                        <span className={`d-inline-grid p-2 rounded-3 bg-${tone} bg-opacity-10 text-${tone}`}>
                                            <Icon size={20} aria-hidden="true" />
                                        </span>
                                        <div>
                                            <div className="small text-secondary">{label}</div>
                                            <div className="fw-bold fs-5">{formatMoney(value)}</div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="row g-3 mb-4">
                        <div className="col-lg-5">
                            <section className="card border-0 shadow-sm h-100">
                                <div className="card-body">
                                    <h2 className="h6 fw-bold">Theo hình thức thanh toán</h2>
                                    <p className="small text-secondary">{report.invoiceCount} hóa đơn lập trong kỳ · tổng {formatMoney(report.totalBilled)}</p>
                                    {report.byMethod.length === 0 ? (
                                        <p className="text-secondary mb-0">Chưa có giao dịch trong kỳ.</p>
                                    ) : (
                                        <table className="table table-sm mb-0">
                                            <thead><tr><th>Hình thức</th><th className="text-end">Lượt</th><th className="text-end">Thu</th><th className="text-end">Hoàn</th></tr></thead>
                                            <tbody>
                                                {report.byMethod.map((m) => (
                                                    <tr key={m.method}>
                                                        <td>{METHOD_LABEL[m.method] || m.method}</td>
                                                        <td className="text-end">{m.count}</td>
                                                        <td className="text-end">{formatMoney(m.collected)}</td>
                                                        <td className="text-end">{formatMoney(m.refunded)}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    )}
                                </div>
                            </section>
                        </div>
                        <div className="col-lg-7">
                            <section className="card border-0 shadow-sm h-100">
                                <div className="card-body">
                                    <h2 className="h6 fw-bold mb-3">Tiền thu theo ngày</h2>
                                    <div className="d-grid gap-1" style={{ maxHeight: 320, overflowY: "auto" }}>
                                        {report.byDay.map((d) => (
                                            <div key={d.date} className="d-flex align-items-center gap-2 small">
                                                <span style={{ width: 52 }} className="text-secondary">
                                                    {new Date(d.date).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" })}
                                                </span>
                                                <div className="flex-grow-1 bg-light rounded" style={{ height: 10 }}>
                                                    <div className="bg-success rounded" style={{ height: 10, width: `${(d.collected / maxDay) * 100}%` }} />
                                                </div>
                                                <span style={{ width: 110 }} className="text-end">{formatMoney(d.collected)}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </section>
                        </div>
                    </div>

                    <section className="card border-0 shadow-sm">
                        <div className="card-body">
                            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                                <h2 className="h6 fw-bold mb-0">Hóa đơn trong kỳ ({visibleInvoices.length})</h2>
                                <AppSelect className="w-auto" compact value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Lọc trạng thái">
                                    <option value="">Tất cả trạng thái</option>
                                    {Object.entries(STATUS_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                                </AppSelect>
                            </div>
                            <div className="table-responsive">
                                <table className="table table-sm align-middle mb-0">
                                    <thead><tr><th>Số hóa đơn</th><th>Bệnh nhân</th><th>Ngày lập</th><th>Trạng thái</th><th className="text-end">Tổng</th><th className="text-end">Đã thu</th><th className="text-end">Còn nợ</th></tr></thead>
                                    <tbody>
                                        {visibleInvoices.length === 0 ? (
                                            <tr><td colSpan="7" className="text-center text-secondary py-4">Không có hóa đơn.</td></tr>
                                        ) : visibleInvoices.map((invoice) => (
                                            <tr key={invoice.invoiceId}>
                                                <td>{invoice.invoiceNumber}</td>
                                                <td>{invoice.patientName}</td>
                                                <td>{new Date(invoice.createdAt).toLocaleDateString("vi-VN")}</td>
                                                <td>{STATUS_LABEL[invoice.status] || invoice.status}</td>
                                                <td className="text-end">{formatMoney(invoice.totalAmount)}</td>
                                                <td className="text-end">{formatMoney(invoice.amountPaid - invoice.amountRefunded)}</td>
                                                <td className="text-end fw-semibold">{formatMoney(invoice.balanceDue)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </section>
                </>
            )}
        </div>
    );
}
