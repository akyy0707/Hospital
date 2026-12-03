import { useState } from "react";
import { BRAND } from "../theme";
import { Button, Field, TextInput, Select, Modal } from "../components/ui";
import { formatDate } from "../utils/format";
import './PrescriptionDetail.css'; // Thêm import CSS

export default function PrescriptionDetail({ prescription, medicines, busy, onClose, onAddItem, onUpdateItem, onRemoveItem }) {
  const [addingItem, setAddingItem] = useState(false);
  const [editingItemId, setEditingItemId] = useState(null);
  const [newItem, setNewItem] = useState({ medicineId: "", quantity: 1, dosage: "", frequency: "", duration: "", instruction: "" });
  const [editForm, setEditForm] = useState(null);

  const medicineById = (id) => medicines.find((m) => m.medicineId === id);
  const availableToAdd = medicines.filter((m) => m.isActive && !prescription.items.some((i) => i.medicineId === m.medicineId));

  return (
    <Modal
      open
      onClose={onClose}
      title={`Chi tiết đơn thuốc ${prescription.prescriptionCode}`}
      wide
      footer={<Button variant="ghost" onClick={onClose}>Đóng</Button>}
    >
      <div className="pd-info-grid" style={{ backgroundColor: BRAND.blueSoft }}>
        <div>
          <span className="pd-info-label" style={{ color: BRAND.sub }}>Bệnh nhân</span>
          <span className="pd-info-value" style={{ color: BRAND.ink }}>{prescription.patientName}</span>
        </div>
        <div>
          <span className="pd-info-label" style={{ color: BRAND.sub }}>Bác sĩ kê đơn</span>
          <span className="pd-info-value" style={{ color: BRAND.ink }}>{prescription.doctorName}</span>
        </div>
        <div>
          <span className="pd-info-label" style={{ color: BRAND.sub }}>Ngày kê</span>
          <span className="pd-info-value" style={{ color: BRAND.ink }}>{formatDate(prescription.prescriptionDate)}</span>
        </div>
      </div>

      <div className="pd-table-wrap">
        <table className="pd-table">
        <thead>
          <tr className="pd-table-header" style={{ borderColor: BRAND.line, color: BRAND.sub }}>
            <th>Tên thuốc</th>
            <th>SL</th>
            <th>Liều dùng</th>
            <th>Tần suất</th>
            <th>Số ngày</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {prescription.items.map((it) => {
            const med = medicineById(it.medicineId);
            const editing = editingItemId === it.prescriptionItemId;
            return (
              <tr key={it.prescriptionItemId} className="pd-table-row" style={{ borderColor: BRAND.line }}>
                {editing ? (
                  <>
                    <td className="pd-td pd-font-medium" style={{ color: BRAND.ink }}>{med?.medicineName}</td>
                    <td className="pd-td"><TextInput type="number" min={1} value={editForm.quantity} onChange={(e) => setEditForm({ ...editForm, quantity: e.target.value })} /></td>
                    <td className="pd-td"><TextInput value={editForm.dosage} onChange={(e) => setEditForm({ ...editForm, dosage: e.target.value })} /></td>
                    <td className="pd-td"><TextInput value={editForm.frequency} onChange={(e) => setEditForm({ ...editForm, frequency: e.target.value })} /></td>
                    <td className="pd-td"><TextInput value={editForm.duration} onChange={(e) => setEditForm({ ...editForm, duration: e.target.value })} /></td>
                    <td className="pd-td pd-right">
                      <Button size="sm" disabled={busy} onClick={async () => { const saved = await onUpdateItem(it.prescriptionItemId, { ...editForm, quantity: Number(editForm.quantity) }); if (saved) setEditingItemId(null); }}>Lưu</Button>
                      <Button size="sm" variant="ghost" onClick={() => setEditingItemId(null)} style={{ marginLeft: '4px' }}>Hủy</Button>
                    </td>
                  </>
                ) : (
                  <>
                    <td className="pd-td pd-py3 pd-font-medium" style={{ color: BRAND.ink }}>{med?.medicineName || "—"}</td>
                    <td className="pd-td pd-py3" style={{ color: BRAND.ink }}>{it.quantity} {med?.unit}</td>
                    <td className="pd-td pd-py3" style={{ color: BRAND.sub }}>{it.dosage || "—"}</td>
                    <td className="pd-td pd-py3" style={{ color: BRAND.sub }}>{it.frequency || "—"}</td>
                    <td className="pd-td pd-py3" style={{ color: BRAND.sub }}>{it.duration || "—"}</td>
                    <td className="pd-td pd-py3 pd-right">
                      <span className="pd-row-actions">
                        <Button size="sm" variant="outline" onClick={() => { setEditingItemId(it.prescriptionItemId); setEditForm(it); }}>Sửa</Button>
                        <Button size="sm" variant="dangerOutline" disabled={busy} onClick={() => onRemoveItem(it.prescriptionItemId)}>Xóa</Button>
                      </span>
                    </td>
                  </>
                )}
              </tr>
            );
          })}
        </tbody>
        </table>
      </div>

      {prescription.items.some((it) => it.instruction) && (
        <div className="pd-instructions" style={{ color: BRAND.sub }}>
          {prescription.items.filter((it) => it.instruction).map((it) => (
            <p key={it.prescriptionItemId} className="pd-instruction-line">
              • {medicineById(it.medicineId)?.medicineName}: {it.instruction}
            </p>
          ))}
        </div>
      )}

      {addingItem ? (
        <div className="pd-add-box" style={{ borderColor: BRAND.line }}>
          <div className="pd-add-grid">
            <div className="pd-col-4"><Field label="Thuốc"><Select value={newItem.medicineId} onChange={(e) => setNewItem({ ...newItem, medicineId: e.target.value })}><option value="">-- Chọn thuốc --</option>{availableToAdd.map((m) => (<option key={m.medicineId} value={m.medicineId}>{m.medicineName}</option>))}</Select></Field></div>
            <div className="pd-col-2"><Field label="Số lượng"><TextInput type="number" min={1} value={newItem.quantity} onChange={(e) => setNewItem({ ...newItem, quantity: e.target.value })} /></Field></div>
            <div className="pd-col-2"><Field label="Liều dùng"><TextInput value={newItem.dosage} onChange={(e) => setNewItem({ ...newItem, dosage: e.target.value })} /></Field></div>
            <div className="pd-col-2"><Field label="Tần suất"><TextInput value={newItem.frequency} onChange={(e) => setNewItem({ ...newItem, frequency: e.target.value })} /></Field></div>
            <div className="pd-col-2"><Field label="Số ngày"><TextInput value={newItem.duration} onChange={(e) => setNewItem({ ...newItem, duration: e.target.value })} /></Field></div>
            <div className="pd-col-10"><TextInput value={newItem.instruction} onChange={(e) => setNewItem({ ...newItem, instruction: e.target.value })} placeholder="Ghi chú cách dùng" /></div>
            <div className="pd-col-2 pd-flex-end">
              <Button size="sm" disabled={!newItem.medicineId || Number(newItem.quantity) <= 0 || busy} onClick={async () => { const added = await onAddItem({ ...newItem, medicineId: Number(newItem.medicineId), quantity: Number(newItem.quantity) }); if (added) { setAddingItem(false); setNewItem({ medicineId: "", quantity: 1, dosage: "", frequency: "", duration: "", instruction: "" }); } }}>Thêm</Button>
              <Button size="sm" variant="ghost" onClick={() => setAddingItem(false)} style={{ marginLeft: '4px' }}>Hủy</Button>
            </div>
          </div>
        </div>
      ) : (
        <Button size="sm" variant="outline" className="pd-add-btn-trigger" disabled={availableToAdd.length === 0} onClick={() => setAddingItem(true)}>
          Thêm thuốc vào đơn
        </Button>
      )}
    </Modal>
  );
}