import { useState } from "react";
import DiagnosticQueue from "../../components/DiagnosticQueue";

export default function TechnicianPage() {
    const [type, setType] = useState("Lab");

    return (
        <div className="staff-page-content">
            <header className="doctor-subpage-heading">
                <div>
                    <span className="doctor-dashboard-eyebrow">KẾT QUẢ CẬN LÂM SÀNG</span>
                    <h1>Khu vực kỹ thuật viên</h1>
                    <p>Thực hiện chỉ định và nhập kết quả xét nghiệm, chẩn đoán hình ảnh.</p>
                </div>
            </header>
            <div className="doctor-workflow-tabs" role="group" aria-label="Loại chỉ định">
                <button
                    type="button"
                    className={type === "Lab" ? "is-active" : ""}
                    aria-pressed={type === "Lab"}
                    onClick={() => setType("Lab")}
                >
                    Xét nghiệm
                </button>
                <button
                    type="button"
                    className={type === "Imaging" ? "is-active" : ""}
                    aria-pressed={type === "Imaging"}
                    onClick={() => setType("Imaging")}
                >
                    Chẩn đoán hình ảnh
                </button>
            </div>
            <DiagnosticQueue key={type} type={type} className="doctor-diagnostic-queue" />
        </div>
    );
}