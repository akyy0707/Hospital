import { useState } from "react";
import DiagnosticQueue from "../../components/DiagnosticQueue";

export default function TechnicianPage() {
    const [type, setType] = useState("Lab");

    return (
        <div className="container py-4">
            <div className="mb-3">
                <h1 className="h3 fw-bold mb-1">Khu vực kỹ thuật viên</h1>
                <p className="text-secondary mb-0">Thực hiện chỉ định và nhập kết quả xét nghiệm, chẩn đoán hình ảnh.</p>
            </div>
            <div className="btn-group" role="group" aria-label="Loại chỉ định">
                <button
                    type="button"
                    className={`btn ${type === "Lab" ? "btn-primary" : "btn-outline-primary"}`}
                    onClick={() => setType("Lab")}
                >
                    Xét nghiệm
                </button>
                <button
                    type="button"
                    className={`btn ${type === "Imaging" ? "btn-primary" : "btn-outline-primary"}`}
                    onClick={() => setType("Imaging")}
                >
                    Chẩn đoán hình ảnh
                </button>
            </div>
            <DiagnosticQueue key={type} type={type} />
        </div>
    );
}