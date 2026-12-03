import { useCallback, useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { QrCode, ScanLine } from "lucide-react";
import billingService from "../../services/billingService";
import patientService from "../../services/patientService";
import BankTransferPanel from "../../components/billing/BankTransferPanel";
import { formatDate, formatMoney } from "../../utils/format";
import "../../components/billing/billing-payment.css";

const STATUS_LABEL = {
    Unpaid: "Chưa thanh toán",
    PartiallyPaid: "Thanh toán một phần",
    Paid: "Đã thanh toán",
    PartiallyRefunded: "Hoàn tiền một phần",
    Refunded: "Đã hoàn tiền",
};

const PAYMENT_QR_PREFIX = "HEALHUB-PAY:";

/** QR mã thanh toán của một lượt khám để thu ngân quét. */
function PaymentCodeCard({ encounterId }) {
    const [code, setCode] = useState("");
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;
        billingService.getMyPaymentCode(encounterId)
            .then((data) => {
                if (active) setCode(data.paymentCode);
            })
            .catch((err) => {
                if (active) setError(err?.response?.data?.message || "Không lấy được mã thanh toán.");
            });
        return () => {
            active = false;
        };
    }, [encounterId]);

    if (error) return <div className="alert alert-danger mb-0">{error}</div>;
    if (!code) return <p className="text-secondary mb-0">Đang tạo mã thanh toán...</p>;

    return (
        <div className="pay-code-card">
            <QRCodeSVG value={`${PAYMENT_QR_PREFIX}${code}`} size={176} marginSize={2} />
            <span className="pay-code-card__value">{code}</span>
            <p>Đưa mã này cho thu ngân quét hoặc đọc mã. Mã không chứa thông tin cá nhân của bạn.</p>
        </div>
    );
}

const PICKUP_QR_PREFIX = "HEALHUB-RX:";
const SETTLED_STATUSES = ["Paid", "PartiallyRefunded"];

/** QR nhận thuốc: hiện sau khi thanh toán xong, nhà thuốc quét để cấp thuốc. */
function MedicinePickupCard({ encounterId }) {
    const [pickup, setPickup] = useState(null);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;
        billingService.getMyMedicinePickup(encounterId)
            .then((data) => {
                if (active) setPickup(data);
            })
            .catch((err) => {
                if (active) setError(err?.response?.data?.message || "Không lấy được mã nhận thuốc.");
            });
        return () => {
            active = false;
        };
    }, [encounterId]);

    if (error) return <div className="alert alert-danger mt-3 mb-0">{error}</div>;
    if (!pickup || pickup.status === "NoMedicine" || pickup.status === "Unpaid") return null;

    if (pickup.status === "Collected") {
        return (
            <div className="alert alert-success mt-3 mb-0">
                Bạn đã nhận đủ thuốc của lượt khám này.
            </div>
        );
    }

    return (
        <div className="pay-pickup mt-3">
            <div className="pay-pickup__text">
                <h3 className="h6 fw-bold mb-1">Mã nhận thuốc</h3>
                <p className="mb-2">
                    Hóa đơn đã thanh toán. Mời bạn xuống <strong>nhà thuốc</strong> và đưa mã này cho dược sĩ quét để nhận thuốc.
                </p>
                {pickup.dispensedQuantity > 0 && (
                    <p className="small text-secondary mb-0">
                        Đã nhận {pickup.dispensedQuantity}/{pickup.prescribedQuantity} đơn vị thuốc.
                    </p>
                )}
            </div>
            <div className="pay-code-card">
                <QRCodeSVG value={`${PICKUP_QR_PREFIX}${pickup.pickupCode}`} size={176} marginSize={2} />
                <span className="pay-code-card__value">{pickup.pickupCode}</span>
            </div>
        </div>
    );
}

function InvoiceCard({ invoice, onPaid, paymentConfig }) {
    const [panel, setPanel] = useState(null);
    const loadTransfer = useCallback(
        () => billingService.getMyBankTransfer(invoice.invoiceId),
        [invoice.invoiceId],
    );
    const loadInvoice = useCallback(async () => {
        const all = await billingService.getMyInvoices();
        return all.find((item) => item.invoiceId === invoice.invoiceId);
    }, [invoice.invoiceId]);

    const toggle = (name) => setPanel((current) => (current === name ? null : name));

    return (
        <section className="card border-0 shadow-sm mb-3">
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

                {invoice.balanceDue > 0 && (
                    <>
                        <div className="d-flex flex-wrap gap-2 mt-3">
                            <button
                                type="button"
                                className={`btn btn-sm ${panel === "code" ? "btn-primary" : "btn-outline-primary"}`}
                                onClick={() => toggle("code")}
                                aria-expanded={panel === "code"}
                            >
                                <ScanLine size={16} className="me-1" aria-hidden="true" />
                                Thanh toán tại quầy
                            </button>
                            <button
                                type="button"
                                className={`btn btn-sm ${panel === "transfer" ? "btn-primary" : "btn-outline-primary"}`}
                                onClick={() => toggle("transfer")}
                                aria-expanded={panel === "transfer"}
                                disabled={!paymentConfig.bankTransferEnabled}
                                title={paymentConfig.bankTransferEnabled ? undefined : "Bệnh viện chưa bật thanh toán chuyển khoản"}
                            >
                                <QrCode size={16} className="me-1" aria-hidden="true" />
                                Chuyển khoản QR
                            </button>
                        </div>
                        {panel === "code" && (
                            <div className="mt-3"><PaymentCodeCard encounterId={invoice.encounterId} /></div>
                        )}
                        {panel === "transfer" && (
                            <div className="mt-3">
                                <BankTransferPanel
                                    loadTransfer={loadTransfer}
                                    loadInvoice={loadInvoice}
                                    onPaid={onPaid}
                                    autoConfirm={paymentConfig.autoConfirmEnabled}
                                />
                            </div>
                        )}
                    </>
                )}
                {invoice.balanceDue <= 0 && SETTLED_STATUSES.includes(invoice.status) && (
                    <MedicinePickupCard encounterId={invoice.encounterId} />
                )}
            </div>
        </section>
    );
}

export default function PatientInvoicesPage() {
    const [invoices, setInvoices] = useState([]);
    const [pendingEncounters, setPendingEncounters] = useState([]);
    const [openCodeFor, setOpenCodeFor] = useState(null);
    const [paymentConfig, setPaymentConfig] = useState({ bankTransferEnabled: false, autoConfirmEnabled: false });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const load = useCallback(async () => {
        try {
            const [invoiceData, encounterData, config] = await Promise.all([
                billingService.getMyInvoices(),
                patientService.getMyEncounters(),
                billingService.getPaymentConfig().catch(() => null),
            ]);
            if (config) setPaymentConfig(config);
            setInvoices(Array.isArray(invoiceData) ? invoiceData : []);
            setPendingEncounters(
                (Array.isArray(encounterData) ? encounterData : [])
                    .filter((item) => item.status === "Closed" && !item.invoiceStatus),
            );
        } catch (err) {
            setError(err?.response?.data?.message || "Không thể tải hóa đơn.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const run = async () => {
            await load();
        };
        run();
    }, [load]);

    return (
        <div className="container py-4">
            <h1 className="h3 fw-bold mb-1">Hóa đơn của tôi</h1>
            <p className="text-secondary">
                Thanh toán tại quầy bằng mã QR hoặc chuyển khoản trực tiếp qua ngân hàng.
            </p>
            {error && <div className="alert alert-danger">{error}</div>}

            {loading ? (
                <div className="text-center py-5"><div className="spinner-border text-primary" role="status" /></div>
            ) : (
                <>
                    {pendingEncounters.length > 0 && (
                        <section className="card border-0 shadow-sm mb-4">
                            <div className="card-body">
                                <h2 className="h6 fw-bold mb-1">Chờ thanh toán tại quầy</h2>
                                <p className="small text-secondary">
                                    Lượt khám đã kết thúc nhưng chưa có hóa đơn. Đưa mã thanh toán cho thu ngân để lập hóa đơn.
                                </p>
                                <ul className="list-group">
                                    {pendingEncounters.map((item) => (
                                        <li key={item.encounterId} className="list-group-item">
                                            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                                                <span>
                                                    <strong>{new Date(item.appointmentDate).toLocaleDateString("vi-VN")}</strong>
                                                    {" · "}{item.departmentName}
                                                    <small className="d-block text-secondary">BS {item.doctorName} · {item.appointmentCode}</small>
                                                </span>
                                                <button
                                                    type="button"
                                                    className="btn btn-sm btn-outline-primary"
                                                    aria-expanded={openCodeFor === item.encounterId}
                                                    onClick={() => setOpenCodeFor((current) => (current === item.encounterId ? null : item.encounterId))}
                                                >
                                                    <ScanLine size={16} className="me-1" aria-hidden="true" />
                                                    {openCodeFor === item.encounterId ? "Ẩn mã" : "Hiện mã thanh toán"}
                                                </button>
                                            </div>
                                            {openCodeFor === item.encounterId && (
                                                <div className="mt-3"><PaymentCodeCard encounterId={item.encounterId} /></div>
                                            )}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </section>
                    )}

                    {invoices.length === 0 ? (
                        <p className="text-secondary">Bạn chưa có hóa đơn nào.</p>
                    ) : (
                        invoices.map((invoice) => (
                            <InvoiceCard key={invoice.invoiceId} invoice={invoice} onPaid={load} paymentConfig={paymentConfig} />
                        ))
                    )}
                </>
            )}
        </div>
    );
}
