import React, { useMemo, useState } from "react";
import { Plus, Pencil, Trash2, Search, PackageSearch, Ban, Pill, AlertTriangle, Save } from "lucide-react";
import { BRAND } from "../theme";
import { Button, IconButton, Badge, Field, TextInput, TextArea, Modal, EmptyState } from "../components/ui";
import { formatMoney } from "../utils/format";
import './MedicineManagement.css'; // Thêm import CSS

export default function MedicineManagement({ api, notify }) {
  const { medicines } = api;
  const [query, setQuery] = useState("");
  const [onlyActive, setOnlyActive] = useState(false);
  const [modal, setModal] = useState(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return medicines.filter((m) => {
      if (onlyActive && !m.isActive) return false;
      if (!q) return true;
      return m.medicineName.toLowerCase().includes(q) || m.medicineCode.toLowerCase().includes(q);
    });
  }, [medicines, query, onlyActive]);

  return (
    <div className="med-mgmt-container">
      <div className="med-mgmt-header">
        <div>
          <h2 className="med-mgmt-title" style={{ color: BRAND.ink }}>Danh mục thuốc</h2>
          <p className="med-mgmt-desc" style={{ color: BRAND.sub }}>Quản lý thuốc dùng để kê đơn cho bệnh nhân.</p>
        </div>
        <Button onClick={() => setModal({ mode: "create" })}>
          <Plus size={16} /> Thêm thuốc
        </Button>
      </div>

      <div className="med-mgmt-filters">
        <div className="med-mgmt-search-wrapper">
          <Search size={15} className="med-mgmt-search-icon" style={{ color: BRAND.sub }} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm theo tên hoặc mã thuốc..."
            className="med-mgmt-search-input"
            style={{ borderColor: BRAND.line, "--tw-ring-color": "#cfe0f5" }}
          />
        </div>
        <label className="med-mgmt-checkbox-label" style={{ color: BRAND.ink }}>
          <input type="checkbox" checked={onlyActive} onChange={(e) => setOnlyActive(e.target.checked)} />
          Chỉ hiện thuốc đang dùng
        </label>
      </div>

      <div className="med-mgmt-table-wrapper" style={{ borderColor: BRAND.line }}>
        {filtered.length === 0 ? (
          <EmptyState icon={PackageSearch} title="Không tìm thấy thuốc phù hợp" />
        ) : (
          <table className="med-mgmt-table">
            <thead>
              <tr className="med-mgmt-table-head-row" style={{ borderColor: BRAND.line, color: BRAND.sub }}>
                <th>Mã thuốc</th>
                <th>Tên thuốc</th>
                <th>Đơn vị</th>
                <th>Đơn giá</th>
                <th>Trạng thái</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((m) => (
                <tr key={m.medicineId} className="med-mgmt-table-row" style={{ borderColor: BRAND.line }}>
                  <td className="med-code" style={{ color: BRAND.sub }}>{m.medicineCode}</td>
                  <td>
                    <div className="med-name" style={{ color: BRAND.ink }}>{m.medicineName}</div>
                    {m.description && <div className="med-desc" style={{ color: BRAND.sub }}>{m.description}</div>}
                  </td>
                  <td style={{ color: BRAND.sub }}>{m.unit}</td>
                  <td style={{ color: BRAND.sub }}>{formatMoney(m.price)}</td>
                  <td>
                    {m.isActive ? (
                      <Badge tone="teal">Đang dùng</Badge>
                    ) : (
                      <Badge tone="red"><Ban size={11} /> Ngừng cung cấp</Badge>
                    )}
                  </td>
                  <td className="med-actions">
                    <div className="med-action-buttons">
                      <IconButton icon={Pencil} tone="blue" onClick={() => setModal({ mode: "edit", data: m })} />
                      <IconButton
                        icon={Trash2}
                        tone="red"
                        onClick={() => {
                          const res = api.deleteMedicine(m.medicineId);
                          notify("success", res.softDeleted ? "Thuốc đã được kê đơn trước đó nên chỉ chuyển sang ngừng cung cấp." : "Đã xóa thuốc khỏi danh mục.");
                        }}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {modal && (
        <MedicineModal
          mode={modal.mode}
          data={modal.data}
          existingCodes={medicines.map((m) => m.medicineCode)}
          onClose={() => setModal(null)}
          onSubmit={(dto) => {
            if (modal.mode === "create") { api.createMedicine(dto); notify("success", "Đã thêm thuốc mới."); } 
            else { api.updateMedicine(modal.data.medicineId, dto); notify("success", "Đã cập nhật thông tin thuốc."); }
            setModal(null);
          }}
        />
      )}
    </div>
  );
}

function MedicineModal({ mode, data, existingCodes, onClose, onSubmit }) {
  const [form, setForm] = useState(data || { medicineCode: "", medicineName: "", unit: "", price: "", description: "", isActive: true });
  const [error, setError] = useState("");

  function handleSubmit() {
    if (!form.medicineName.trim()) return setError("Tên thuốc không được để trống.");
    if (!form.medicineCode.trim()) return setError("Mã thuốc không được để trống.");
    if (mode === "create" && existingCodes.includes(form.medicineCode.trim())) return setError("Mã thuốc đã tồn tại.");
    setError("");
    onSubmit({ ...form, price: form.price === "" ? null : Number(form.price) });
  }

  return (
    <Modal open onClose={onClose} title={mode === "create" ? "Thêm thuốc mới" : "Sửa thông tin thuốc"} icon={Pill} footer={<><Button variant="ghost" onClick={onClose}>Hủy</Button><Button onClick={handleSubmit}><Save size={15} /> Lưu</Button></>}>
      {error && (
        <div className="med-error-box" style={{ backgroundColor: BRAND.redSoft, color: BRAND.red }}>
          <AlertTriangle size={15} /> {error}
        </div>
      )}
      <div className="med-modal-body">
        <div className="med-modal-grid">
          <Field label="Mã thuốc" required><TextInput value={form.medicineCode} disabled={mode === "edit"} onChange={(e) => setForm({ ...form, medicineCode: e.target.value })} placeholder="VD: TH006" /></Field>
          <Field label="Đơn vị"><TextInput value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} placeholder="VD: Viên, Chai, Ống" /></Field>
        </div>
        <Field label="Tên thuốc" required><TextInput value={form.medicineName} onChange={(e) => setForm({ ...form, medicineName: e.target.value })} placeholder="VD: Paracetamol 500mg" /></Field>
        <Field label="Đơn giá (đ)"><TextInput type="number" min={0} value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} placeholder="VD: 1500" /></Field>
        <Field label="Mô tả"><TextArea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
        {mode === "edit" && (
          <label className="med-mgmt-checkbox-label" style={{ color: BRAND.ink }}>
            <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
            Đang cung cấp (bỏ chọn nếu ngừng sử dụng thuốc này)
          </label>
        )}
      </div>
    </Modal>
  );
}