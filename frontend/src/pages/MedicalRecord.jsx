import React, { useEffect, useState } from "react";
import {
  User,
  Stethoscope,
  CalendarDays,
  Star,
  Pencil,
  FileText,
  ClipboardList,
  Pill,
  ChevronRight,
  ClipboardPlus,
  Save,
  Info,
} from "lucide-react";
import { BRAND } from "../theme";
import { Button, Field, TextInput, TextArea, Modal, EmptyState, InfoBlock, Badge } from "../components/ui";
import { formatDate } from "../utils/format";
import DiagnosisForm from "./DiagnosisForm";
import './MedicalRecord.css'; // Thêm import CSS

export default function MedicalRecord({
  record,
  diagnoses,
  prescriptions,
  api,
  notify,
  onOpenPrescriptionForm,
  onOpenPrescriptionDetail,
  onCreateNewRecord,
  onSelectRecord,
}) {
  const [tab, setTab] = useState("info");
  const [showEdit, setShowEdit] = useState(false);

  useEffect(() => {
    setTab("info");
  }, [record?.medicalRecordId]);

  if (!record) {
    return (
      <div className="mr-empty-container" style={{ borderColor: BRAND.line }}>
        <EmptyState
          icon={FileText}
          title="Chọn một bệnh án để xem chi tiết"
          hint="Hoặc tạo bệnh án mới khi bệnh nhân đến khám theo lịch hẹn."
          action={
            <Button onClick={onCreateNewRecord}>
              <ClipboardPlus size={15} /> Tạo bệnh án mới
            </Button>
          }
        />
      </div>
    );
  }

  const recordPrescriptions = prescriptions.filter((p) => p.medicalRecordId === record.medicalRecordId);
  const primaryDx = diagnoses.find((d) => d.medicalRecordId === record.medicalRecordId && d.isPrimary);
  const otherVisits = api.getHistoryByPatient(record.patientId).filter((r) => r.medicalRecordId !== record.medicalRecordId);

  return (
    <div className="mr-main-container" style={{ borderColor: BRAND.line }}>
      {/* Header */}
      <div className="mr-header" style={{ borderColor: BRAND.line }}>
        <div>
          <div className="mr-header-title-group">
            <span
              className="mr-header-avatar"
              style={{ backgroundColor: BRAND.blueSoft, color: BRAND.blue }}
            >
              <User size={16} />
            </span>
            <div>
              <h2 className="mr-header-patient-name" style={{ color: BRAND.ink }}>
                {record.patientName}
              </h2>
              <p className="mr-header-patient-id" style={{ color: BRAND.sub }}>
                Mã bệnh án #{record.medicalRecordId} · Lịch hẹn #{record.appointmentId}
              </p>
            </div>
          </div>
          <div className="mr-header-tags" style={{ color: BRAND.sub }}>
            <span className="mr-header-tag">
              <Stethoscope size={13} /> {record.doctorName} · {record.department}
            </span>
            <span className="mr-header-tag">
              <CalendarDays size={13} /> {formatDate(record.visitDate)}
            </span>
            {primaryDx && (
              <Badge tone="blue">
                <Star size={11} /> {primaryDx.diagnosisName}
              </Badge>
            )}
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={() => setShowEdit(true)}>
          <Pencil size={14} /> Cập nhật
        </Button>
      </div>

      {otherVisits.length > 0 && (
        <div className="mr-history-section" style={{ borderColor: BRAND.line, backgroundColor: "#fbfdff" }}>
          <p className="mr-history-title" style={{ color: BRAND.sub }}>
            Lịch sử khám khác của {record.patientName}
          </p>
          <div className="mr-history-list">
            {otherVisits.map((v) => (
              <button
                key={v.medicalRecordId}
                onClick={() => onSelectRecord && onSelectRecord(v.medicalRecordId)}
                className="mr-history-btn"
                style={{ borderColor: BRAND.line, color: BRAND.ink }}
              >
                <span className="mr-history-btn-date">{formatDate(v.visitDate).split(" ")[0]}</span>
                <span style={{ color: BRAND.sub }}> · {v.doctorName}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="mr-tabs-wrapper" style={{ borderColor: BRAND.line }}>
        {[
          { key: "info", label: "Thông tin khám", icon: FileText },
          { key: "diagnosis", label: `Chẩn đoán (${diagnoses.filter((d) => d.medicalRecordId === record.medicalRecordId).length})`, icon: ClipboardList },
          { key: "prescription", label: `Đơn thuốc (${recordPrescriptions.length})`, icon: Pill },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className="mr-tab-btn"
            style={{ color: tab === t.key ? BRAND.blue : BRAND.sub }}
          >
            <t.icon size={14} /> {t.label}
            {tab === t.key && <span className="mr-tab-indicator" style={{ backgroundColor: BRAND.blue }} />}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="mr-tab-content">
        {tab === "info" && (
          <div className="mr-info-grid">
            <InfoBlock label="Triệu chứng" value={record.symptoms} />
            <InfoBlock label="Khám lâm sàng" value={record.examination} />
            <InfoBlock label="Kết luận" value={record.conclusion} />
            <InfoBlock label="Hướng điều trị" value={record.treatment} />
            <div className="mr-info-grid-full">
              <InfoBlock label="Ghi chú" value={record.note || "Không có"} />
            </div>
          </div>
        )}

        {tab === "diagnosis" && (
          <DiagnosisForm medicalRecordId={record.medicalRecordId} diagnoses={diagnoses} api={api} notify={notify} />
        )}

        {tab === "prescription" && (
          <div>
            <div className="mr-prescription-header">
              <p className="mr-prescription-desc" style={{ color: BRAND.sub }}>
                Các đơn thuốc đã kê cho lần khám này.
              </p>
              <Button size="sm" onClick={() => onOpenPrescriptionForm(record)}>
                <ClipboardPlus size={15} /> Kê đơn thuốc
              </Button>
            </div>

            {recordPrescriptions.length === 0 ? (
              <EmptyState icon={Pill} title="Chưa có đơn thuốc nào" hint="Kê đơn thuốc mới cho bệnh nhân dựa trên chẩn đoán." />
            ) : (
              <table className="mr-table">
                <thead>
                  <tr className="mr-table-header-row" style={{ borderColor: BRAND.line, color: BRAND.sub }}>
                    <th>Mã đơn</th>
                    <th>Ngày kê</th>
                    <th>Số loại thuốc</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {recordPrescriptions.map((p) => (
                    <tr key={p.prescriptionId} className="mr-table-row" style={{ borderColor: BRAND.line }}>
                      <td className="mr-table-cell-bold" style={{ color: BRAND.ink }}>
                        {p.prescriptionCode}
                      </td>
                      <td style={{ color: BRAND.sub }}>{formatDate(p.prescriptionDate)}</td>
                      <td style={{ color: BRAND.sub }}>{p.items.length}</td>
                      <td className="mr-table-cell-right">
                        <Button size="sm" variant="outline" onClick={() => onOpenPrescriptionDetail(p.prescriptionId)}>
                          Xem chi tiết <ChevronRight size={14} />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>

      <EditRecordModal open={showEdit} record={record} onClose={() => setShowEdit(false)} onSave={(dto) => {
        api.updateMedicalRecord(record.medicalRecordId, dto);
        setShowEdit(false);
        notify("success", "Đã cập nhật bệnh án.");
      }} />
    </div>
  );
}

export function NewRecordModal({ open, onClose, onCreate }) {
  const [form, setForm] = useState(emptyForm());

  function emptyForm() {
    return {
      appointmentId: "", patientName: "", patientId: "", doctorName: "", doctorId: "",
      department: "", symptoms: "", examination: "", conclusion: "", treatment: "", note: "",
    };
  }

  useEffect(() => {
    if (open) setForm(emptyForm());
  }, [open]);

  const canSubmit = form.appointmentId && form.patientName && form.doctorName;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Tạo bệnh án mới"
      icon={ClipboardPlus}
      wide
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Hủy</Button>
          <Button
            disabled={!canSubmit}
            onClick={() => onCreate({
                appointmentId: Number(form.appointmentId) || Date.now(),
                patientId: Number(form.patientId) || Date.now(),
                patientName: form.patientName,
                doctorId: Number(form.doctorId) || 1,
                doctorName: form.doctorName,
                department: form.department,
                symptoms: form.symptoms,
                examination: form.examination,
                conclusion: form.conclusion,
                treatment: form.treatment,
                note: form.note,
              })
            }
          >
            <Save size={15} /> Lưu bệnh án
          </Button>
        </>
      }
    >
      <div className="mr-modal-info-box" style={{ backgroundColor: BRAND.blueSoft, color: BRAND.blueDeep }}>
        <Info size={15} className="mr-modal-info-icon" />
        Bệnh án được tạo dựa trên một lịch hẹn đã xác nhận (Appointment) khi bệnh nhân đến khám.
      </div>
      <div className="mr-modal-grid">
        <Field label="Mã lịch hẹn (AppointmentId)" required>
          <TextInput value={form.appointmentId} onChange={(e) => setForm({ ...form, appointmentId: e.target.value })} placeholder="VD: 5002" />
        </Field>
        <Field label="Mã bệnh nhân (PatientId)">
          <TextInput value={form.patientId} onChange={(e) => setForm({ ...form, patientId: e.target.value })} placeholder="VD: 3" />
        </Field>
        <Field label="Tên bệnh nhân" required>
          <TextInput value={form.patientName} onChange={(e) => setForm({ ...form, patientName: e.target.value })} placeholder="VD: Nguyễn Văn A" />
        </Field>
        <Field label="Bác sĩ khám" required>
          <TextInput value={form.doctorName} onChange={(e) => setForm({ ...form, doctorName: e.target.value })} placeholder="VD: BS. Trần Thị B" />
        </Field>
        <Field label="Khoa">
          <TextInput value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} placeholder="VD: Khoa Nội tổng quát" />
        </Field>
        <div />
        <div className="mr-modal-grid-full"><Field label="Triệu chứng"><TextArea rows={2} value={form.symptoms} onChange={(e) => setForm({ ...form, symptoms: e.target.value })} /></Field></div>
        <div className="mr-modal-grid-full"><Field label="Khám lâm sàng"><TextArea rows={2} value={form.examination} onChange={(e) => setForm({ ...form, examination: e.target.value })} /></Field></div>
        <div className="mr-modal-grid-full"><Field label="Kết luận"><TextArea rows={2} value={form.conclusion} onChange={(e) => setForm({ ...form, conclusion: e.target.value })} /></Field></div>
        <div className="mr-modal-grid-full"><Field label="Hướng điều trị"><TextArea rows={2} value={form.treatment} onChange={(e) => setForm({ ...form, treatment: e.target.value })} /></Field></div>
        <div className="mr-modal-grid-full"><Field label="Ghi chú"><TextArea rows={2} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></Field></div>
      </div>
    </Modal>
  );
}

function EditRecordModal({ open, record, onClose, onSave }) {
  const [form, setForm] = useState(record);

  useEffect(() => {
    if (open) setForm(record);
  }, [open, record]);

  if (!form) return null;

  return (
    <Modal open={open} onClose={onClose} title="Cập nhật bệnh án" icon={Pencil} wide footer={<><Button variant="ghost" onClick={onClose}>Hủy</Button><Button onClick={() => onSave(form)}><Save size={15} /> Lưu thay đổi</Button></>}>
      <div className="mr-modal-grid">
        <Field label="Triệu chứng"><TextArea rows={3} value={form.symptoms} onChange={(e) => setForm({ ...form, symptoms: e.target.value })} /></Field>
        <Field label="Khám lâm sàng"><TextArea rows={3} value={form.examination} onChange={(e) => setForm({ ...form, examination: e.target.value })} /></Field>
        <Field label="Kết luận"><TextArea rows={3} value={form.conclusion} onChange={(e) => setForm({ ...form, conclusion: e.target.value })} /></Field>
        <Field label="Hướng điều trị"><TextArea rows={3} value={form.treatment} onChange={(e) => setForm({ ...form, treatment: e.target.value })} /></Field>
        <div className="mr-modal-grid-full"><Field label="Ghi chú"><TextArea rows={2} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></Field></div>
      </div>
    </Modal>
  );
}