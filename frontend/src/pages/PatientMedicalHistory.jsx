import { useMemo, useState } from "react";
import { Search, Plus } from "lucide-react";
import { BRAND } from "../theme";
import { Button, Badge } from "../components/ui";
import { formatDate } from "../utils/format";
import './PatientMedicalHistory.css'; // Thêm import CSS

export default function PatientMedicalHistory({ records, diagnoses, selectedId, onSelect, onCreateNew }) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const sorted = [...records].sort((a, b) => new Date(b.visitDate) - new Date(a.visitDate));
    if (!q) return sorted;
    return sorted.filter(
      (r) =>
        r.patientName.toLowerCase().includes(q) ||
        r.doctorName.toLowerCase().includes(q) ||
        String(r.medicalRecordId).includes(q)
    );
  }, [records, query]);

  return (
    <div className="pmh-container" style={{ borderColor: BRAND.line }}>
      <div className="pmh-header" style={{ borderColor: BRAND.line }}>
        <div className="pmh-header-title-bar">
          <h2 className="pmh-title" style={{ color: BRAND.ink }}>Lịch sử bệnh án</h2>
          <Button size="sm" onClick={onCreateNew}>
            <Plus size={15} /> Tạo mới
          </Button>
        </div>
        <div className="pmh-search-wrapper">
          <Search size={15} className="pmh-search-icon" style={{ color: BRAND.sub }} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm theo bệnh nhân, bác sĩ..."
            className="pmh-search-input"
            style={{ borderColor: BRAND.line, "--tw-ring-color": "#cfe0f5" }}
          />
        </div>
      </div>

      <div className="pmh-list">
        {filtered.length === 0 && (
          <p className="pmh-empty" style={{ color: BRAND.sub }}>Không tìm thấy bệnh án phù hợp.</p>
        )}

        {filtered.map((r) => {
          const dx = diagnoses.find((d) => d.medicalRecordId === r.medicalRecordId && d.isPrimary);
          const primaryDiagnosisName = r.primaryDiagnosisName || dx?.diagnosisName;
          const active = r.medicalRecordId === selectedId;
          return (
            <button
              key={r.medicalRecordId}
              onClick={() => onSelect(r.medicalRecordId)}
              className="pmh-item-btn"
              style={{ borderColor: BRAND.line, backgroundColor: active ? BRAND.blueSoft : "transparent" }}
            >
              <div className="pmh-item-header">
                <span className="pmh-item-name" style={{ color: active ? BRAND.blue : BRAND.ink }}>
                  {r.patientName}
                </span>
                <span className="pmh-item-date" style={{ color: BRAND.sub }}>
                  {formatDate(r.visitDate).split(" ")[0]}
                </span>
              </div>
              <div className="pmh-item-doctor" style={{ color: BRAND.sub }}>
                {r.doctorName}{r.department ? ` · ${r.department}` : ""}
              </div>
              {primaryDiagnosisName ? <Badge tone="blue">{primaryDiagnosisName}</Badge> : <Badge tone="slate">Chưa có chẩn đoán</Badge>}
            </button>
          );
        })}
      </div>
    </div>
  );
}