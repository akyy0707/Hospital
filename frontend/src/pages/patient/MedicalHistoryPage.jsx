import { useEffect, useState, useCallback } from "react";
import patientService from "../../services/patientService";
import "../../styles/patient.css";

function MedicalHistoryPage() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");


  const loadHistory = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const data = await patientService.getMedicalHistory();

      setHistory(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
      const run = async () => {
          await loadHistory();
      };
      run();
  }, [loadHistory]);

  if (loading) {
    return (
      <div className="patient-page">
        <div className="loading">
          Đang tải lịch sử khám...
        </div>
      </div>
    );
  }

  return (
    <div className="patient-page">

      <div className="page-header">
        <h1>Lịch sử khám bệnh</h1>
        <p>
          Xem lại thông tin các lần khám và điều trị
        </p>
      </div>

      {error && (
        <div className="alert error">
          {error}
        </div>
      )}

      {history.length === 0 && !error && (
        <div className="empty-state">
          <div className="empty-icon">📋</div>

          <h2>
            Chưa có lịch sử khám
          </h2>

          <p>
            Thông tin các lần khám của bạn
            sẽ xuất hiện tại đây.
          </p>
        </div>
      )}

      <div className="medical-history-list">

        {history.map((record) => (
          <MedicalRecordCard
            key={record.medicalRecordId}
            record={record}
          />
        ))}

      </div>

    </div>
  );
}

function MedicalRecordCard({ record }) {
  const [expanded, setExpanded] = useState(false);

  const formatDate = (date) => {
    if (!date) return "—";

    return new Date(date).toLocaleDateString(
      "vi-VN"
    );
  };

  return (
    <div className="medical-record-card">

      <div className="medical-record-header">

        <div className="medical-record-date">
          <span className="date-icon">
            📅
          </span>

          <div>
            <strong>
              {formatDate(record.visitDate)}
            </strong>

            <small>
              Ngày khám
            </small>
          </div>
        </div>

        <div className="doctor-info">
          <strong>
            BS. {record.doctorName || "Chưa cập nhật"}
          </strong>

          <span>
            {record.departmentName ||
              "Chưa cập nhật khoa"}
          </span>
        </div>

        <button
          className="btn-outline"
          onClick={() =>
            setExpanded(!expanded)
          }
        >
          {expanded
            ? "Thu gọn"
            : "Xem chi tiết"}
        </button>

      </div>

      <div className="medical-summary">

        <div>
          <span>Triệu chứng</span>
          <p>
            {record.symptoms || "Không có dữ liệu"}
          </p>
        </div>

        <div>
          <span>Kết luận</span>
          <p>
            {record.conclusion || "Không có dữ liệu"}
          </p>
        </div>

      </div>

      {expanded && (
        <div className="medical-detail">

          <div className="detail-section">
            <h3>🔍 Khám lâm sàng</h3>

            <p>
              {record.examination ||
                "Không có dữ liệu"}
            </p>
          </div>

          <div className="detail-section">
            <h3>💊 Điều trị</h3>

            <p>
              {record.treatment ||
                "Không có dữ liệu"}
            </p>
          </div>

          <div className="detail-section">
            <h3>📝 Ghi chú</h3>

            <p>
              {record.note ||
                "Không có dữ liệu"}
            </p>
          </div>

          {/* DIAGNOSES */}

          {record.diagnoses?.length > 0 && (
            <div className="detail-section">

              <h3>
                🩺 Chẩn đoán
              </h3>

              <div className="tag-list">

                {record.diagnoses.map(
                  (diagnosis, index) => (
                    <span
                      className="medical-tag"
                      key={index}
                    >
                      {typeof diagnosis ===
                      "string"
                        ? diagnosis
                        : diagnosis.name ||
                          diagnosis.diagnosisName ||
                          "Chẩn đoán"}
                    </span>
                  )
                )}

              </div>

            </div>
          )}

          {/* PRESCRIPTIONS */}

          {record.prescriptions?.length > 0 && (
            <div className="detail-section">

              <h3>
                💊 Đơn thuốc
              </h3>

              {record.prescriptions.map(
                (prescription, index) => (
                  <div
                    className="prescription-card"
                    key={index}
                  >
                    <strong>
                      {prescription.medicineName ||
                        prescription.name ||
                        `Đơn thuốc ${index + 1}`}
                    </strong>

                    {prescription.items?.map(
                      (item, itemIndex) => (
                        <div
                          className="medicine-item"
                          key={itemIndex}
                        >
                          <span>
                            {item.medicineName ||
                              item.name ||
                              "Thuốc"}
                          </span>

                          <span>
                            {item.quantity
                              ? `SL: ${item.quantity}`
                              : ""}
                          </span>
                        </div>
                      )
                    )}
                  </div>
                )
              )}

            </div>
          )}

          {/* LAB RESULTS */}

          {record.labResults?.length > 0 && (
            <div className="detail-section">

              <h3>
                🧪 Kết quả xét nghiệm
              </h3>

              <div className="result-list">

                {record.labResults.map(
                  (result, index) => (
                    <div
                      className="result-item"
                      key={index}
                    >
                      <strong>
                        {result.testName ||
                          result.name ||
                          "Xét nghiệm"}
                      </strong>

                      <span>
                        {result.result ||
                          result.value ||
                          "—"}
                      </span>
                    </div>
                  )
                )}

              </div>

            </div>
          )}

          {/* IMAGING */}

          {record.imagingResults?.length > 0 && (
            <div className="detail-section">

              <h3>
                🩻 Kết quả hình ảnh
              </h3>

              {record.imagingResults.map(
                (result, index) => (
                  <div
                    className="imaging-item"
                    key={index}
                  >
                    <strong>
                      {result.title ||
                        result.name ||
                        "Kết quả hình ảnh"}
                    </strong>

                    <p>
                      {result.conclusion ||
                        result.result ||
                        "—"}
                    </p>
                  </div>
                )
              )}

            </div>
          )}

        </div>
      )}

    </div>
  );
}

export default MedicalHistoryPage;