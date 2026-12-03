import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AlertCircle, Search, Stethoscope } from "lucide-react";
import { Button, Field, Select, TextInput } from "../components/ui";
import medicalModuleService from "../services/medicalModuleService";
import PatientMedicalHistory from "./PatientMedicalHistory";
import MedicalRecord, { NewRecordModal } from "./MedicalRecord";
import PrescriptionForm from "./PrescriptionForm";
import PrescriptionDetail from "./PrescriptionDetail";
import "./MedicalRecordsWorkspace.css";

export default function MedicalRecordsWorkspace() {
  // URL giữ trạng thái tra cứu để F5 vẫn mở lại đúng chỗ:
  // /medical-record?patientId=..|doctorId=..&recordId=..  (trang lượt khám mở kèm appointmentId)
  const [searchParams, setSearchParams] = useSearchParams();
  const [preset] = useState(() => ({
    type: searchParams.get("doctorId") ? "doctor" : "patient",
    id: Number(searchParams.get("doctorId") || searchParams.get("patientId")) || null,
    appointmentId: Number(searchParams.get("appointmentId")) || null,
    recordId: Number(searchParams.get("recordId")) || null,
  }));
  const [lookupType, setLookupType] = useState(preset.type);
  const [lookupId, setLookupId] = useState(preset.id ? String(preset.id) : "");
  const [records, setRecords] = useState([]);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [medicines, setMedicines] = useState([]);
  const [showRecordForm, setShowRecordForm] = useState(false);
  const [showPrescriptionForm, setShowPrescriptionForm] = useState(false);
  const [prescriptionRecord, setPrescriptionRecord] = useState(null);
  const [activePrescription, setActivePrescription] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);

  function notify(type, message) {
    setNotice({ type, message });
  }

  useEffect(() => {
    let active = true;
    medicalModuleService.getMedicines({ onlyActive: false })
      .then((data) => {
        if (active) setMedicines(data || []);
      })
      .catch((error) => {
        if (active) notify("error", error.message);
      });

    return () => {
      active = false;
    };
  }, []);

  const loadRecord = useCallback(async (id) => {
    const data = await medicalModuleService.getMedicalRecord(id);
    setSelectedRecord(data);
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      next.set("recordId", String(id));
      next.delete("appointmentId");
      return next;
    }, { replace: true });
    return data;
  }, [setSearchParams]);

  // Tải danh sách bệnh án; ưu tiên mở bệnh án theo recordId, rồi theo lịch hẹn, cuối cùng là bản mới nhất.
  const fetchHistory = useCallback(async (type, id, preferredAppointmentId = null, preferredRecordId = null) => {
    const params = { [type === "patient" ? "patientId" : "doctorId"]: String(id) };
    if (preferredAppointmentId) params.appointmentId = String(preferredAppointmentId);
    setSearchParams(params, { replace: true });
    setBusy(true);
    setNotice(null);
    setSelectedRecord(null);
    try {
      const data = type === "patient"
        ? await medicalModuleService.getMedicalRecordsByPatient(id)
        : await medicalModuleService.getMedicalRecordsByDoctor(id);
      const list = data || [];
      setRecords(list);
      const preferred = preferredAppointmentId
        ? list.find((record) => record.appointmentId === preferredAppointmentId)
        : null;
      const remembered = preferredRecordId
        ? list.find((record) => record.medicalRecordId === preferredRecordId)
        : null;
      const target = remembered || preferred || list[0];
      if (target) await loadRecord(target.medicalRecordId);
      return { list, hasPreferred: Boolean(preferred) };
    } catch (error) {
      setRecords([]);
      notify("error", error.message);
      return { list: [], hasPreferred: false };
    } finally {
      setBusy(false);
    }
  }, [loadRecord, setSearchParams]);

  useEffect(() => {
    if (!preset.id) return;
    const run = async () => {
      const { hasPreferred } = await fetchHistory(preset.type, preset.id, preset.appointmentId, preset.recordId);
      // Lịch hẹn chưa có bệnh án: mở form tạo mới với mã lịch hẹn điền sẵn.
      if (preset.appointmentId && !hasPreferred) setShowRecordForm(true);
    };
    run();
  }, [fetchHistory, preset]);

  async function loadHistory(event) {
    event.preventDefault();
    const id = Number(lookupId);
    if (!Number.isInteger(id) || id <= 0) {
      notify("error", "Nhập mã bệnh nhân hoặc bác sĩ hợp lệ.");
      return;
    }
    await fetchHistory(lookupType, id);
  }

  async function selectRecord(id) {
    setBusy(true);
    setNotice(null);
    try {
      await loadRecord(id);
    } catch (error) {
      notify("error", error.message);
    } finally {
      setBusy(false);
    }
  }

  async function refreshSelectedRecord() {
    if (selectedRecord?.medicalRecordId) {
      await loadRecord(selectedRecord.medicalRecordId);
    }
  }

  const diagnosisApi = {
    getHistoryByPatient: (patientId) => records.filter((record) => record.patientId === patientId),
    updateMedicalRecord: async (id, data) => {
      const updated = await medicalModuleService.updateMedicalRecord(id, {
        symptoms: data.symptoms,
        examination: data.examination,
        conclusion: data.conclusion,
        treatment: data.treatment,
        note: data.note,
      });
      setSelectedRecord(updated);
      return updated;
    },
    createDiagnosis: async (data) => {
      const result = await medicalModuleService.createDiagnosis(data);
      await refreshSelectedRecord();
      return result;
    },
    updateDiagnosis: async (id, data) => {
      const result = await medicalModuleService.updateDiagnosis(id, data);
      await refreshSelectedRecord();
      return result;
    },
    deleteDiagnosis: async (id) => {
      const result = await medicalModuleService.deleteDiagnosis(id);
      await refreshSelectedRecord();
      return result;
    },
  };

  async function createMedicalRecord(data) {
    setBusy(true);
    try {
      const created = await medicalModuleService.createMedicalRecord(data);
      setShowRecordForm(false);
      notify("success", "Đã tạo bệnh án từ lịch hẹn.");
      await loadRecord(created.medicalRecordId);
      if (lookupId) {
        const id = Number(lookupId);
        const list = lookupType === "patient"
          ? await medicalModuleService.getMedicalRecordsByPatient(id)
          : await medicalModuleService.getMedicalRecordsByDoctor(id);
        setRecords(list || []);
      }
    } catch (error) {
      notify("error", error.message);
    } finally {
      setBusy(false);
    }
  }

  async function createPrescription(data) {
    setBusy(true);
    try {
      await medicalModuleService.createPrescription(data);
      setShowPrescriptionForm(false);
      notify("success", "Đã lưu đơn thuốc.");
      await refreshSelectedRecord();
    } catch (error) {
      notify("error", error.message);
    } finally {
      setBusy(false);
    }
  }

  async function openPrescription(id) {
    setBusy(true);
    try {
      setActivePrescription(await medicalModuleService.getPrescription(id));
    } catch (error) {
      notify("error", error.message);
    } finally {
      setBusy(false);
    }
  }

  async function updatePrescription(action, successMessage) {
    setBusy(true);
    try {
      const updated = await action();
      setActivePrescription(updated);
      await refreshSelectedRecord();
      notify("success", successMessage);
      return true;
    } catch (error) {
      notify("error", error.message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  const diagnoses = selectedRecord?.diagnoses || [];
  const prescriptions = selectedRecord?.prescriptions || [];

  return (
    <div className="medical-workspace">
      <header className="medical-workspace__hero">
        <span className="medical-workspace__hero-icon" aria-hidden="true">
          <Stethoscope size={23} />
        </span>
        <div>
          <p className="medical-workspace__eyebrow">HỒ SƠ ĐIỀU TRỊ</p>
          <h1>Hồ sơ bệnh án</h1>
          <p className="medical-workspace__subtitle">
            Tra cứu lịch sử khám, chẩn đoán và đơn thuốc theo bệnh nhân hoặc bác sĩ.
          </p>
        </div>
      </header>

      {notice && (
        <div
          role={notice.type === "error" ? "alert" : "status"}
          className={`medical-workspace__notice medical-workspace__notice--${notice.type}`}
        >
          {notice.type === "error" && <AlertCircle size={16} />}
          {notice.message}
          <button type="button" onClick={() => setNotice(null)} aria-label="Đóng thông báo">×</button>
        </div>
      )}

      <section className="medical-workspace__lookup">
        <form onSubmit={loadHistory} className="medical-workspace__lookup-form">
          <Field label="Tra cứu theo">
            <Select className="medical-workspace__select" value={lookupType} onChange={(event) => setLookupType(event.target.value)}>
              <option value="patient">Mã bệnh nhân</option>
              <option value="doctor">Mã bác sĩ</option>
            </Select>
          </Field>
          <Field label={lookupType === "patient" ? "Mã bệnh nhân" : "Mã bác sĩ"} required>
            <TextInput type="number" min="1" value={lookupId} onChange={(event) => setLookupId(event.target.value)} />
          </Field>
          <Button type="submit" disabled={busy}>
            <Search size={15} /> {busy ? "Đang tải..." : "Tìm bệnh án"}
          </Button>
        </form>
      </section>

      <div className="medical-workspace__record-grid">
        <PatientMedicalHistory
          records={records}
          diagnoses={[]}
          selectedId={selectedRecord?.medicalRecordId}
          onSelect={selectRecord}
          onCreateNew={() => setShowRecordForm(true)}
        />
        <MedicalRecord
          key={selectedRecord?.medicalRecordId || "empty-record"}
          record={selectedRecord}
          records={records}
          diagnoses={diagnoses}
          prescriptions={prescriptions}
          api={diagnosisApi}
          notify={notify}
          onOpenPrescriptionForm={(record) => {
            setPrescriptionRecord(record);
            setShowPrescriptionForm(true);
          }}
          onOpenPrescriptionDetail={openPrescription}
          onCreateNewRecord={() => setShowRecordForm(true)}
          onSelectRecord={selectRecord}
        />
      </div>

      <NewRecordModal
        key={showRecordForm ? "record-form-open" : "record-form-closed"}
        open={showRecordForm}
        onClose={() => setShowRecordForm(false)}
        onCreate={createMedicalRecord}
        defaultAppointmentId={preset.appointmentId}
      />
      <PrescriptionForm
        key={`${showPrescriptionForm}-${prescriptionRecord?.medicalRecordId || "new"}`}
        open={showPrescriptionForm}
        medicines={medicines.filter((medicine) => medicine.isActive)}
        records={records}
        prefillRecord={prescriptionRecord}
        onClose={() => setShowPrescriptionForm(false)}
        onSubmit={createPrescription}
      />
      {activePrescription && (
        <PrescriptionDetail
          busy={busy}
          prescription={activePrescription}
          medicines={medicines}
          onClose={() => setActivePrescription(null)}
          onAddItem={(data) => updatePrescription(
            () => medicalModuleService.addPrescriptionItem(activePrescription.prescriptionId, data),
            "Đã thêm thuốc vào đơn.",
          )}
          onUpdateItem={(itemId, data) => updatePrescription(
            () => medicalModuleService.updatePrescriptionItem(activePrescription.prescriptionId, itemId, data),
            "Đã cập nhật thuốc trong đơn.",
          )}
          onRemoveItem={(itemId) => updatePrescription(
            () => medicalModuleService.removePrescriptionItem(activePrescription.prescriptionId, itemId),
            "Đã xóa thuốc khỏi đơn.",
          )}
        />
      )}
    </div>
  );
}
