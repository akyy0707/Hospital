import { useEffect, useMemo, useState } from "react";
import { Plus, Pencil, Trash2, Search, PackageSearch, Ban, Pill, AlertTriangle, Save } from "lucide-react";
import { BRAND } from "../theme";
import { Button, IconButton, Badge, Field, TextInput, TextArea, Modal, EmptyState } from "../components/ui";
import medicalModuleService from "../services/medicalModuleService";
import { formatMoney } from "../utils/format";
import './MedicineManagement.css'; // Thêm import CSS

export default function MedicineManagement() {
  const [medicines, setMedicines] = useState([]);
  const [query, setQuery] = useState("");
  const [onlyActive, setOnlyActive] = useState(false);
  const [modal, setModal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    let active = true;
    medicalModuleService.getMedicines({ onlyActive: false })
      .then((data) => {
        if (active) setMedicines(data || []);
      })
      .catch((error) => {
        if (active) setNotice({ type: "error", message: error.message });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function refreshMedicines() {
    setMedicines(await medicalModuleService.getMedicines({ onlyActive: false }));
  }

  async function saveMedicine(dto) {
    setBusy(true);
    try {
      if (modal.mode === "create") {
        await medicalModuleService.createMedicine(dto);
      } else {
        await medicalModuleService.updateMedicine(modal.data.medicineId, dto);
      }
      await refreshMedicines();
      setModal(null);
      setNotice({ type: "success", message: modal.mode === "create" ? "Đã thêm thuốc." : "Đã cập nhật thuốc." });
    } catch (error) {
      setNotice({ type: "error", message: error.message });
    } finally {
      setBusy(false);
    }
  }

  async function deleteMedicine(medicine) {
    if (!window.confirm(`Xóa hoặc ngừng cung cấp thuốc ${medicine.medicineName}?`)) return;
    setBusy(true);
    try {
      await medicalModuleService.deleteMedicine(medicine.medicineId);
      await refreshMedicines();
      setNotice({ type: "success", message: "Đã xóa hoặc ngừng cung cấp thuốc." });
    } catch (error) {
      setNotice({ type: "error", message: error.message });
    } finally {
      setBusy(false);
    }
  }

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
      {notice && (
        <div role={notice.type === "error" ? "alert" : "status"} className="med-error-box" style={{ color: notice.type === "error" ? BRAND.red : BRAND.blue }}>
          <AlertTriangle size={15} /> {notice.message}
          <button type="button" onClick={() => setNotice(null)} aria-label="Đóng thông báo">×</button>
        </div>
      )}
      <div className="med-mgmt-header">
        <div>
          <div className="med-mgmt-title-row">
            <span className="med-mgmt-title-icon" aria-hidden="true"><Pill size={19} /></span>
            <div>
              <h2 className="med-mgmt-title" style={{ color: BRAND.ink }}>Danh mục thuốc</h2>
              <p className="med-mgmt-desc" style={{ color: BRAND.sub }}>Quản lý thuốc dùng để kê đơn cho bệnh nhân.</p>
            </div>
          </div>
        </div>
        <Button disabled={busy} onClick={() => setModal({ mode: "create" })}>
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
        {loading ? (
          <p role="status">Đang tải danh mục thuốc...</p>
        ) : notice?.type === "error" && medicines.length === 0 ? null : filtered.length === 0 ? (
          <EmptyState
            icon={PackageSearch}
            title={
              medicines.length === 0
                ? "Danh mục thuốc chưa có dữ liệu"
                : onlyActive && !query.trim()
                  ? "Không có thuốc đang sử dụng"
                  : "Không tìm thấy thuốc phù hợp"
            }
          />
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
                        disabled={busy}
                        onClick={() => {
                          deleteMedicine(m);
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
          busy={busy}
          onClose={() => setModal(null)}
          onSubmit={saveMedicine}
        />
      )}
    </div>
  );
}

function MedicineModal({ mode, data, existingCodes, busy, onClose, onSubmit }) {
  const [form, setForm] = useState(data || { medicineCode: "", medicineName: "", unit: "", price: "", description: "", isActive: true });
  const [error, setError] = useState("");

  function handleSubmit() {
    const medicineCode = form.medicineCode.trim();
    const medicineName = form.medicineName.trim();
    const unit = form.unit.trim();
    const price = form.price === "" ? null : Number(form.price);
    if (!medicineName) return setError("Tên thuốc không được để trống.");
    if (medicineName.length > 200) return setError("Tên thuốc không được vượt quá 200 ký tự.");
    if (!medicineCode) return setError("Mã thuốc không được để trống.");
    if (medicineCode.length > 30) return setError("Mã thuốc không được vượt quá 30 ký tự.");
    if (!unit) return setError("Đơn vị thuốc không được để trống.");
    if (unit.length > 30) return setError("Đơn vị thuốc không được vượt quá 30 ký tự.");
    if (price !== null && (!Number.isFinite(price) || price < 0)) return setError("Đơn giá phải là số không âm.");
    if (mode === "create" && existingCodes.some((code) => code.toLowerCase() === medicineCode.toLowerCase())) return setError("Mã thuốc đã tồn tại.");
    setError("");
    onSubmit({ ...form, medicineCode, medicineName, unit, price });
  }

  return (
    <Modal open onClose={onClose} title={mode === "create" ? "Thêm thuốc mới" : "Sửa thông tin thuốc"} icon={Pill} footer={<><Button variant="ghost" onClick={onClose}>Hủy</Button><Button disabled={busy} onClick={handleSubmit}><Save size={15} /> {busy ? "Đang lưu..." : "Lưu"}</Button></>}>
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