import { useState } from "react";
import { Plus, Trash2, ClipboardPlus, Save } from "lucide-react";
import { BRAND } from "../theme";
import { Button, IconButton, Field, TextInput, TextArea, Select, Modal } from "../components/ui";
import { formatDate } from "../utils/format";
import './PrescriptionForm.css'; // Thêm import CSS

export default function PrescriptionForm({ open, medicines, records, prefillRecord, busy, onClose, onSubmit }) {
  const [medicalRecordId, setMedicalRecordId] = useState(prefillRecord?.medicalRecordId || "");
  const [note, setNote] = useState("");
  const [items, setItems] = useState([blankItem()]);

  function blankItem() {
    return { medicineId: "", quantity: 1, dosage: "", frequency: "", duration: "", instruction: "" };
  }

  const record = records.find((r) => r.medicalRecordId === Number(medicalRecordId));
  const selectedMedicineIds = items.map((item) => item.medicineId).filter(Boolean);
  const hasDuplicateMedicine = new Set(selectedMedicineIds).size !== selectedMedicineIds.length;
  const canSubmit = medicalRecordId && items.length > 0 && items.every((i) => i.medicineId && Number(i.quantity) > 0) && !hasDuplicateMedicine;

  function updateItem(idx, patch) {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  }
  function removeRow(idx) {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Kê đơn thuốc"
      icon={ClipboardPlus}
      wide
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Hủy</Button>
          <Button
            disabled={!canSubmit || busy}
            onClick={() => onSubmit({
                medicalRecordId: Number(medicalRecordId),
                note,
                items: items.map((i) => ({ ...i, medicineId: Number(i.medicineId), quantity: Number(i.quantity) })),
              })
            }
          >
            <Save size={15} /> {busy ? "Đang lưu..." : "Lưu đơn thuốc"}
          </Button>
        </>
      }
    >
      <div className="pf-section">
        <Field
          label="Bệnh án"
          required
          hint={record ? `${record.patientName} · ${record.doctorName} · ${formatDate(record.visitDate)}` : "Chọn bệnh án cần kê đơn"}
        >
          <Select value={medicalRecordId} onChange={(e) => setMedicalRecordId(e.target.value)} disabled={!!prefillRecord}>
            <option value="">-- Chọn bệnh án --</option>
            {records.map((r) => (
              <option key={r.medicalRecordId} value={r.medicalRecordId}>
                #{r.medicalRecordId} · {r.patientName} · {formatDate(r.visitDate)}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <div className="pf-list-header">
        <p className="pf-list-title" style={{ color: BRAND.ink }}>Danh sách thuốc</p>
        <Button size="sm" variant="outline" onClick={() => setItems((prev) => [...prev, blankItem()])}>
          <Plus size={14} /> Thêm dòng thuốc
        </Button>
      </div>

      <div className="pf-items-wrapper">
        {items.map((it, idx) => (
          <div key={idx} className="pf-item-box" style={{ borderColor: BRAND.line }}>
            <div className="pf-item-grid">
              <div className="pf-col-4">
                <Field label="Thuốc">
                  <Select value={it.medicineId} onChange={(e) => updateItem(idx, { medicineId: e.target.value })}>
                    <option value="">-- Chọn thuốc --</option>
                    {medicines.map((m) => (<option key={m.medicineId} value={m.medicineId}>{m.medicineName}</option>))}
                  </Select>
                </Field>
              </div>
              <div className="pf-col-2"><Field label="Số lượng"><TextInput type="number" min={1} value={it.quantity} onChange={(e) => updateItem(idx, { quantity: e.target.value })} /></Field></div>
              <div className="pf-col-2"><Field label="Liều dùng"><TextInput value={it.dosage} onChange={(e) => updateItem(idx, { dosage: e.target.value })} placeholder="1 viên" /></Field></div>
              <div className="pf-col-2"><Field label="Tần suất"><TextInput value={it.frequency} onChange={(e) => updateItem(idx, { frequency: e.target.value })} placeholder="2 lần/ngày" /></Field></div>
              <div className="pf-col-1"><Field label="Số ngày"><TextInput value={it.duration} onChange={(e) => updateItem(idx, { duration: e.target.value })} placeholder="5" /></Field></div>
              <div className="pf-col-1 pf-delete-wrapper">
                <IconButton icon={Trash2} tone="red" onClick={() => removeRow(idx)} disabled={items.length === 1} />
              </div>
              <div className="pf-col-12">
                <TextInput value={it.instruction} onChange={(e) => updateItem(idx, { instruction: e.target.value })} placeholder="Ghi chú cách dùng (VD: uống sau ăn)" />
              </div>
            </div>
          </div>
        ))}
      </div>
      {hasDuplicateMedicine && <p role="alert">Mỗi loại thuốc chỉ được chọn một lần trong đơn.</p>}

      <div className="pf-note-section">
        <Field label="Ghi chú đơn thuốc">
          <TextArea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ghi chú thêm (nếu có)..." />
        </Field>
      </div>
    </Modal>
  );
}