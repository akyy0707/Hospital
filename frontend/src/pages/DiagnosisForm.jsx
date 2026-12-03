import { useState } from "react";
import { BRAND } from "../theme";
import { Button, Badge, Field, TextInput, TextArea, Modal, EmptyState } from "../components/ui";
import './DiagnosisForm.css'; // Thêm import CSS

export default function DiagnosisForm({ medicalRecordId, diagnoses, api, notify }) {
  const [modal, setModal] = useState(null);
  const [busy, setBusy] = useState(false);

  const recordDiagnoses = diagnoses.filter((d) => d.medicalRecordId === medicalRecordId);

  return (
    <div className="diagnosis-form-container">
      <div className="diagnosis-header">
        <p className="diagnosis-description" style={{ color: BRAND.sub }}>
          Danh sách chẩn đoán trong lần khám này.
        </p>
        <Button size="sm" onClick={() => setModal({ mode: "create" })}>
          Thêm chẩn đoán
        </Button>
      </div>

      {recordDiagnoses.length === 0 ? (
        <EmptyState title="Chưa có chẩn đoán nào" hint="Thêm chẩn đoán để hoàn thiện bệnh án." />
      ) : (
        <div className="diagnosis-list">
          {recordDiagnoses.map((d) => (
            <div key={d.diagnosisId} className="diagnosis-item" style={{ borderColor: BRAND.line }}>
              <div className="diagnosis-item-content">
                <div className="diagnosis-item-title-group">
                  {d.diagnosisCode && (
                    <span className="diagnosis-code" style={{ color: BRAND.sub }}>
                      {d.diagnosisCode}
                    </span>
                  )}
                  <span className="diagnosis-name" style={{ color: BRAND.ink }}>
                    {d.diagnosisName}
                  </span>
                  {d.isPrimary && (
                    <Badge tone="blue">
                      Chính
                    </Badge>
                  )}
                </div>
                {d.description && (
                  <p className="diagnosis-item-desc" style={{ color: BRAND.sub }}>
                    {d.description}
                  </p>
                )}
              </div>
              <div className="diagnosis-item-actions">
                <Button size="sm" variant="outline" onClick={() => setModal({ mode: "edit", data: d })}>Sửa</Button>
                <Button
                  size="sm"
                  variant="dangerOutline"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    try {
                      await api.deleteDiagnosis(d.diagnosisId);
                      notify("success", "Đã xóa chẩn đoán.");
                    } catch (error) {
                      notify("error", error.message);
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  Xóa
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modal && (
        <DiagnosisModal
          mode={modal.mode}
          data={modal.data}
          busy={busy}
          onClose={() => setModal(null)}
          onSubmit={async (dto) => {
            setBusy(true);
            try {
            if (modal.mode === "create") {
              await api.createDiagnosis({ ...dto, medicalRecordId });
              notify("success", "Đã thêm chẩn đoán.");
            } else {
              await api.updateDiagnosis(modal.data.diagnosisId, dto);
              notify("success", "Đã cập nhật chẩn đoán.");
            }
            setModal(null);
            } catch (error) {
              notify("error", error.message);
            } finally {
              setBusy(false);
            }
          }}
        />
      )}
    </div>
  );
}

function DiagnosisModal({ mode, data, busy, onClose, onSubmit }) {
  const [form, setForm] = useState(data || { diagnosisCode: "", diagnosisName: "", description: "", isPrimary: false });
  const canSubmit = form.diagnosisName.trim().length > 0;

  return (
    <Modal
      open
      onClose={onClose}
      title={mode === "create" ? "Thêm chẩn đoán" : "Cập nhật chẩn đoán"}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button disabled={!canSubmit || busy} onClick={() => onSubmit(form)}>
            {busy ? "Đang lưu..." : "Lưu chẩn đoán"}
          </Button>
        </>
      }
    >
      <div className="diagnosis-modal-body">
        <Field label="Mã ICD (nếu có)">
          <TextInput
            value={form.diagnosisCode || ""}
            onChange={(e) => setForm({ ...form, diagnosisCode: e.target.value })}
            placeholder="VD: J02.9"
          />
        </Field>
        <Field label="Tên chẩn đoán" required>
          <TextInput
            value={form.diagnosisName}
            onChange={(e) => setForm({ ...form, diagnosisName: e.target.value })}
            placeholder="VD: Viêm họng cấp"
          />
        </Field>
        <Field label="Mô tả">
          <TextArea rows={3} value={form.description || ""} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </Field>
        <label className="diagnosis-checkbox-label" style={{ color: BRAND.ink }}>
          <input type="checkbox" checked={!!form.isPrimary} onChange={(e) => setForm({ ...form, isPrimary: e.target.checked })} />
          Đây là chẩn đoán chính của bệnh án
        </label>
      </div>
    </Modal>
  );
}