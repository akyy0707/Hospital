import { useEffect, useMemo, useState, useCallback } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  PackagePlus,
  Pill,
  RefreshCw,
  Search,
  Warehouse,
} from "lucide-react";
import { Button, Field, TextInput, Select } from "../components/ui";
import PaymentCodeScanner from "../components/billing/PaymentCodeScanner";
import medicalModuleService from "../services/medicalModuleService";
import "./PharmacyWorkspace.css";

const PAYMENT_LABEL = {
  Paid: "Đã thanh toán",
  Unpaid: "Chưa thanh toán",
  NoInvoice: "Chưa lập hóa đơn",
};

export default function PharmacyWorkspace() {
  const [queue, setQueue] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [batches, setBatches] = useState([]);
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);
  const [activeTab, setActiveTab] = useState("queue");
  const [queueSearch, setQueueSearch] = useState("");
  const [batchSearch, setBatchSearch] = useState("");
  const [dispenseQuantities, setDispenseQuantities] = useState({});
  // Kết quả quét mã nhận thuốc của bệnh nhân (kèm mã đã quét để tải lại sau khi cấp).
  const [pickup, setPickup] = useState(null);
  const [newBatch, setNewBatch] = useState({
    medicineId: "",
    batchNumber: "",
    expiryDate: "",
    costPrice: "",
    openingQuantity: "",
  });

  const loadAll = useCallback(async () => {
    setBusy(true);
    try {
      const [queueData, medicineData, batchData] = await Promise.all([
        medicalModuleService.getPharmacyQueue(),
        medicalModuleService.getMedicines({ onlyActive: true }),
        medicalModuleService.getMedicineBatches(),
      ]);
      setQueue(queueData || []);
      setMedicines(medicineData || []);
      setBatches(batchData || []);
    } catch (error) {
      setNotice({ type: "error", message: error.message });
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
      const run = async () => {
          await loadAll();
      };
      run();
  }, [loadAll]);


  const fetchPickup = useCallback(async (code) => {
    const data = await medicalModuleService.lookupMedicinePickup(code);
    setPickup({ ...data, code });
  }, []);

  const lookupPickup = useCallback(async (code) => {
    setBusy(true);
    setNotice(null);
    try {
      await fetchPickup(code);
    } catch (error) {
      setPickup(null);
      setNotice({ type: "error", message: error.message });
    } finally {
      setBusy(false);
    }
  }, [fetchPickup]);

  const filteredQueue = useMemo(() => {
    const query = queueSearch.trim().toLowerCase();
    if (!query) return queue;
    return queue.filter((prescription) =>
      prescription.prescriptionCode.toLowerCase().includes(query)
      || prescription.patientName.toLowerCase().includes(query)
      || prescription.items.some((item) =>
        item.medicineName.toLowerCase().includes(query)),
    );
  }, [queue, queueSearch]);

  const filteredBatches = useMemo(() => {
    const query = batchSearch.trim().toLowerCase();
    if (!query) return batches;
    return batches.filter((batch) =>
      batch.batchNumber.toLowerCase().includes(query),
    );
  }, [batches, batchSearch]);

  const expiringSoonCount = useMemo(() => {
    const limit = new Date();
    limit.setDate(limit.getDate() + 30);
    return batches.filter((batch) =>
      batch.quantityOnHand > 0
      && new Date(batch.expiryDate) <= limit,
    ).length;
  }, [batches]);

  async function createBatch(event) {
    event.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      await medicalModuleService.createMedicineBatch({
        medicineId: Number(newBatch.medicineId),
        batchNumber: newBatch.batchNumber.trim(),
        expiryDate: newBatch.expiryDate,
        costPrice: newBatch.costPrice === "" ? null : Number(newBatch.costPrice),
        openingQuantity: Number(newBatch.openingQuantity || 0),
      });
      setNewBatch({ medicineId: "", batchNumber: "", expiryDate: "", costPrice: "", openingQuantity: "" });
      setNotice({ type: "success", message: "Đã tạo lô thuốc và ghi giao dịch nhập kho." });
      await loadAll();
    } catch (error) {
      setNotice({ type: "error", message: error.message });
    } finally {
      setBusy(false);
    }
  }

  async function dispense(prescription, item) {
    const remaining = item.quantity - item.alreadyDispensed;
    const quantityRequested = Number(
      dispenseQuantities[item.prescriptionItemId] ?? remaining,
    );
    if (!Number.isInteger(quantityRequested) || quantityRequested <= 0) {
      setNotice({ type: "error", message: "Số lượng cấp phát phải là số nguyên lớn hơn 0." });
      return;
    }
    if (quantityRequested > remaining) {
      setNotice({ type: "error", message: `Chỉ còn ${remaining} ${item.unit} chưa cấp phát.` });
      return;
    }

    setBusy(true);
    setNotice(null);
    try {
      const fefo = await medicalModuleService.getFefoBatches(item.medicineId);
      if (!fefo.length) throw new Error("Không có lô còn hạn và đủ tồn cho thuốc này.");
      const items = [];
      let needed = quantityRequested;
      for (const batch of fefo) {
        if (needed <= 0) break;
        const quantity = Math.min(needed, batch.quantityOnHand);
        if (quantity > 0) items.push({
          prescriptionItemId: item.prescriptionItemId,
          medicineBatchId: batch.medicineBatchId,
          quantityDispensed: quantity,
        });
        needed -= quantity;
      }
      if (needed > 0) throw new Error("Tổng tồn FEFO không đủ số lượng còn cần cấp.");

      await medicalModuleService.confirmDispensation(prescription.prescriptionId, {
        idempotencyKey: `rx-${prescription.prescriptionId}-item-${item.prescriptionItemId}-${new Date().getTime()}`,
        items,
      });
      setNotice({ type: "success", message: "Cấp phát thành công; tồn kho đã được trừ trong transaction." });
      await loadAll();
      if (pickup?.code) await fetchPickup(pickup.code);
    } catch (error) {
      setNotice({ type: "error", message: error.message });
    } finally {
      setBusy(false);
    }
  }

  // Một đơn thuốc kèm nút cấp phát; dùng cho hàng đợi và kết quả quét mã nhận thuốc.
  const renderPrescription = (prescription) => (
    <article key={prescription.prescriptionId} className="pharmacy-prescription">
      <header>
        <div>
          <span className="pharmacy-prescription__code">{prescription.prescriptionCode}</span>
          <h3>{prescription.patientName}</h3>
        </div>
        <span className="pharmacy-prescription__date">
          {new Date(prescription.prescriptionDate).toLocaleDateString("vi-VN")}
          <span className={`pharmacy-pay pharmacy-pay--${prescription.paymentStatus.toLowerCase()}`}>
            {PAYMENT_LABEL[prescription.paymentStatus] || prescription.paymentStatus}
          </span>
        </span>
      </header>
      {!prescription.isPaid && (
        <p className="pharmacy-pay-hint">
          Bệnh nhân cần thanh toán tại quầy thu ngân trước khi nhận thuốc.
        </p>
      )}
      <div className="pharmacy-items">
        {prescription.items.map((item) => {
          const remaining = item.quantity - item.alreadyDispensed;
          const defaultQuantity = dispenseQuantities[item.prescriptionItemId] ?? remaining;
          return (
            <div key={item.prescriptionItemId} className="pharmacy-item">
              <div className="pharmacy-item__main">
                <span className="pharmacy-item__icon"><Pill size={18} /></span>
                <div>
                  <strong>{item.medicineName}</strong>
                  <span>Kê {item.quantity} {item.unit} · Còn cấp {remaining} {item.unit}</span>
                </div>
              </div>
              <div className="pharmacy-item__action">
                <label>
                  <span>Số lượng</span>
                  <input
                    type="number"
                    min="1"
                    max={remaining}
                    value={defaultQuantity}
                    onChange={(event) => setDispenseQuantities((current) => ({
                      ...current,
                      [item.prescriptionItemId]: event.target.value,
                    }))}
                  />
                </label>
                <Button
                  size="sm"
                  disabled={busy || !prescription.isPaid}
                  title={prescription.isPaid ? undefined : "Chưa thanh toán"}
                  onClick={() => dispense(prescription, item)}
                >
                  Cấp phát FEFO
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </article>
  );

  return (
    <div className="pharmacy-page">
      <div className="pharmacy-page__header doctor-subpage-heading">
        <div>
          <p className="pharmacy-page__eyebrow">NHÀ THUỐC</p>
          <h1><Pill size={24} />Hàng đợi và kho lô</h1>
          <p>Kiểm tra đơn, nhập lô và cấp phát theo nguyên tắc FEFO.</p>
        </div>
        <Button variant="outline" disabled={busy} onClick={loadAll}>
          <RefreshCw size={15} /> Làm mới
        </Button>
      </div>

      {notice && (
        <div className={`pharmacy-page__notice pharmacy-page__notice--${notice.type}`}>
          {notice.type === "error" ? <AlertTriangle size={16} /> : <CheckCircle2 size={16} />}
          <span>{notice.message}</span>
          <button type="button" onClick={() => setNotice(null)} aria-label="Đóng thông báo">×</button>
        </div>
      )}

      <div className="pharmacy-page__stats">
        <div className="pharmacy-stat">
          <span className="pharmacy-stat__icon"><ClipboardList size={18} /></span>
          <div><strong>{queue.length}</strong><span>Đơn đang chờ</span></div>
        </div>
        <div className="pharmacy-stat">
          <span className="pharmacy-stat__icon"><Warehouse size={18} /></span>
          <div><strong>{batches.length}</strong><span>Lô trong kho</span></div>
        </div>
        <div className="pharmacy-stat pharmacy-stat--warning">
          <span className="pharmacy-stat__icon"><AlertTriangle size={18} /></span>
          <div><strong>{expiringSoonCount}</strong><span>Lô sắp hết hạn</span></div>
        </div>
      </div>

      <div className="pharmacy-tabs" role="tablist" aria-label="Chức năng nhà thuốc">
        <button type="button" className={activeTab === "queue" ? "active" : ""} onClick={() => setActiveTab("queue")}>
          <ClipboardList size={16} /> Cấp phát
        </button>
        <button type="button" className={activeTab === "inventory" ? "active" : ""} onClick={() => setActiveTab("inventory")}>
          <Warehouse size={16} /> Kho và lô
        </button>
      </div>

      {activeTab === "queue" ? (
        <>
        <section className="pharmacy-panel pharmacy-pickup">
          <div className="pharmacy-panel__heading">
            <div>
              <h2>Quét mã nhận thuốc</h2>
              <p>Bệnh nhân xuất trình QR nhận thuốc (hiện trên mục Hóa đơn sau khi thanh toán).</p>
            </div>
          </div>
          <PaymentCodeScanner
            readerId="pharmacy-pickup-reader"
            label="Mã nhận thuốc"
            placeholder="Nhập mã nhận thuốc (10 ký tự)"
            busy={busy}
            onSubmit={lookupPickup}
          />
          {pickup && (
            <div className="pharmacy-pickup__result">
              <div className="pharmacy-pickup__patient">
                <div>
                  <strong>{pickup.patientName}</strong>
                  <span>Lịch hẹn {pickup.appointmentCode || `#${pickup.encounterId}`}</span>
                </div>
                <span className={`pharmacy-pay pharmacy-pay--${pickup.paymentStatus.toLowerCase()}`}>
                  {PAYMENT_LABEL[pickup.paymentStatus] || pickup.paymentStatus}
                </span>
                <button type="button" className="pharmacy-pickup__close" onClick={() => setPickup(null)} aria-label="Đóng kết quả">×</button>
              </div>
              {pickup.message && (
                <p className={pickup.isPaid && pickup.prescriptions.length === 0 ? "pharmacy-pickup__done" : "pharmacy-pay-hint"}>
                  {pickup.message}
                </p>
              )}
              {pickup.prescriptions.length > 0 && (
                <div className="pharmacy-prescriptions">
                  {pickup.prescriptions.map(renderPrescription)}
                </div>
              )}
            </div>
          )}
        </section>
        <section className="pharmacy-panel">
          <div className="pharmacy-panel__heading">
            <div>
              <h2>Hàng đợi đơn thuốc</h2>
              <p>Chọn số lượng thực cấp cho từng loại thuốc.</p>
            </div>
            <label className="pharmacy-search">
              <Search size={15} />
              <input value={queueSearch} onChange={(event) => setQueueSearch(event.target.value)} placeholder="Tìm đơn hoặc thuốc..." />
            </label>
          </div>

          {filteredQueue.length === 0 ? (
            <div className="pharmacy-empty">
              <CheckCircle2 size={32} />
              <strong>{queue.length === 0 ? "Không có đơn chờ cấp phát" : "Không tìm thấy đơn phù hợp"}</strong>
              <span>{queue.length === 0 ? "Các đơn mới sẽ xuất hiện tại đây." : "Thử tìm bằng mã đơn, tên bệnh nhân hoặc tên thuốc."}</span>
            </div>
          ) : (
            <div className="pharmacy-prescriptions">
              {filteredQueue.map(renderPrescription)}
            </div>
          )}
        </section>
        </>
      ) : (
        <section className="pharmacy-inventory">
          <div className="pharmacy-inventory__create">
            <form onSubmit={createBatch}>
              <div className="pharmacy-panel__heading">
                <div>
                  <h2><PackagePlus size={18} /> Nhập lô thuốc</h2>
                  <p>Thêm số lô, hạn dùng và tồn ban đầu.</p>
                </div>
              </div>
              <div className="pharmacy-batch-form">
                <Field label="Thuốc" required>
                  <Select value={newBatch.medicineId} onChange={(e) => setNewBatch({ ...newBatch, medicineId: e.target.value })}>
                    <option value="">-- Chọn thuốc --</option>
                    {medicines.map((medicine) => <option key={medicine.medicineId} value={medicine.medicineId}>{medicine.medicineName}</option>)}
                  </Select>
                </Field>
                <Field label="Số lô" required>
                  <TextInput value={newBatch.batchNumber} onChange={(e) => setNewBatch({ ...newBatch, batchNumber: e.target.value })} placeholder="VD: LOT-2026-01" />
                </Field>
                <Field label="Hạn dùng" required>
                  <TextInput type="date" value={newBatch.expiryDate} onChange={(e) => setNewBatch({ ...newBatch, expiryDate: e.target.value })} />
                </Field>
                <Field label="Giá nhập">
                  <TextInput type="number" min={0} value={newBatch.costPrice} onChange={(e) => setNewBatch({ ...newBatch, costPrice: e.target.value })} />
                </Field>
                <Field label="Số lượng nhập">
                  <TextInput type="number" min={0} value={newBatch.openingQuantity} onChange={(e) => setNewBatch({ ...newBatch, openingQuantity: e.target.value })} />
                </Field>
                <div className="pharmacy-batch-form__submit">
                  <Button type="submit" disabled={busy || !newBatch.medicineId || !newBatch.batchNumber || !newBatch.expiryDate}>
                    Tạo lô
                  </Button>
                </div>
              </div>
            </form>
          </div>

          <div className="pharmacy-inventory__list">
            <div className="pharmacy-panel__heading">
              <div>
                <h2>Tồn theo lô</h2>
                <p>Danh sách được sắp theo hạn dùng.</p>
              </div>
              <label className="pharmacy-search">
                <Search size={15} />
                <input value={batchSearch} onChange={(event) => setBatchSearch(event.target.value)} placeholder="Tìm số lô..." />
              </label>
            </div>
            <div className="table-responsive">
              <table className="pharmacy-batch-table">
                <thead><tr><th>Số lô</th><th>Hạn dùng</th><th>Tồn hiện tại</th><th>Trạng thái</th></tr></thead>
                <tbody>
                  {filteredBatches.map((batch) => {
                    const expiry = new Date(batch.expiryDate);
                    const expired = expiry < new Date();
                    const soon = !expired && expiry <= new Date(new Date().getTime() + 30 * 86400000);
                    return (
                      <tr key={batch.medicineBatchId}>
                        <td><strong>{batch.batchNumber}</strong></td>
                        <td>{expiry.toLocaleDateString("vi-VN")}</td>
                        <td>{batch.quantityOnHand}</td>
                        <td>
                          <span className={`pharmacy-status ${expired ? "danger" : soon ? "warning" : "safe"}`}>
                            {expired ? "Đã hết hạn" : soon ? "Sắp hết hạn" : "Còn hạn"}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
