import { useEffect, useState } from "react";
import "./ImagingResults.css";

const API_BASE = "http://localhost:5139/api/ImagingResults";

function ImagingResults() {
    const [results, setResults] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);

    const [showModal, setShowModal] = useState(false);
    const [selectedResult, setSelectedResult] = useState(null);

    const [form, setForm] = useState({
        patientId: "",
        medicalRecordId: "",
        imagingType: "X-Ray",
        resultDate: "",
        description: "",
        conclusion: "",
        fileUrl: "",
    });

    // =========================
    // LOAD DATA
    // =========================

    const loadImagingResults = async () => {
        try {
            setLoading(true);

            const response = await fetch(API_BASE);

            if (!response.ok) {
                throw new Error("Không thể tải dữ liệu");
            }

            const data = await response.json();

            setResults(data);
        } catch (error) {
            console.error(error);

            setResults([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadImagingResults();
    }, []);

    // =========================
    // SEARCH
    // =========================

    const filteredResults = results.filter((x) => {
        const keyword = search.toLowerCase().trim();

        if (!keyword) {
            return true;
        }

        const text = `
            ${x.imagingType ?? ""}
            ${x.description ?? ""}
            ${x.conclusion ?? ""}
            ${x.patientId ?? ""}
            ${x.medicalRecordId ?? ""}
        `.toLowerCase();

        return text.includes(keyword);
    });

    // =========================
    // FORM CHANGE
    // =========================

    const handleChange = (e) => {
        const { name, value } = e.target;

        setForm((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    // =========================
    // ADD IMAGING RESULT
    // =========================

    const handleSubmit = async (e) => {
        e.preventDefault();

        const body = {
            patientId: Number(form.patientId),
            medicalRecordId: Number(form.medicalRecordId),
            imagingType: form.imagingType,
            resultDate: form.resultDate
                ? `${form.resultDate}T00:00:00`
                : null,
            description: form.description || null,
            conclusion: form.conclusion || null,
            fileUrl: form.fileUrl || null,
        };

        console.log("POST BODY:", body);

        try {
            const response = await fetch(API_BASE, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(body),
            });

            if (!response.ok) {
                const errorText = await response.text();

                console.error("API ERROR:", errorText);

                throw new Error("Không thể thêm kết quả");
            }

            alert("Thêm kết quả hình ảnh thành công!");

            setForm({
                patientId: "",
                medicalRecordId: "",
                imagingType: "X-Ray",
                resultDate: "",
                description: "",
                conclusion: "",
                fileUrl: "",
            });

            setShowModal(false);

            loadImagingResults();
        } catch (error) {
            console.error(error);

            alert(
                "Thêm kết quả thất bại.\n\n" +
                "Kiểm tra Backend và dữ liệu Patient ID / Medical Record ID."
            );
        }
    };

    // =========================
    // VIEW DETAIL
    // =========================

    const viewImaging = async (id) => {
        try {
            const response = await fetch(`${API_BASE}/${id}`);

            if (!response.ok) {
                throw new Error("Không tìm thấy kết quả");
            }

            const data = await response.json();

            setSelectedResult(data);
        } catch (error) {
            console.error(error);

            alert("Không thể lấy thông tin kết quả hình ảnh.");
        }
    };

    // =========================
    // FORMAT DATE
    // =========================

    const formatDate = (date) => {
        if (!date) {
            return "";
        }

        return new Date(date).toLocaleDateString("vi-VN");
    };

    // =========================
    // RENDER
    // =========================

    return (
        <>
            {/* ================= TOP BAR ================= */}

            <div className="top-bar py-2">
                <div className="container d-flex justify-content-between">
                    <span>
                        <i className="bi bi-heart-pulse me-2"></i>
                        Hệ thống Quản lý Bệnh viện
                    </span>

                    <span>
                        Hotline: 1900 0000
                    </span>
                </div>
            </div>

            {/* ================= NAVBAR ================= */}

            <nav className="navbar navbar-expand-lg sticky-top">
                <div className="container">

                    <a
                        className="navbar-brand brand"
                        href="/"
                    >
                        <i className="bi bi-hospital me-2"></i>
                        HOSPITAL CARE
                    </a>

                    <button
                        className="navbar-toggler"
                        type="button"
                        data-bs-toggle="collapse"
                        data-bs-target="#nav"
                    >
                        <span className="navbar-toggler-icon"></span>
                    </button>

                    <div
                        id="nav"
                        className="collapse navbar-collapse"
                    >
                        <ul className="navbar-nav ms-auto">

                            <li className="nav-item">
                                <a
                                    className="nav-link"
                                    href="/"
                                >
                                    Trang chủ
                                </a>
                            </li>

                            <li className="nav-item">
                                <a
                                    className="nav-link"
                                    href="/lab-results"
                                >
                                    Xét nghiệm
                                </a>
                            </li>

                            <li className="nav-item">
                                <a
                                    className="nav-link active"
                                    href="/imaging-results"
                                >
                                    Hình ảnh
                                </a>
                            </li>

                            <li className="nav-item">
                                <a
                                    className="nav-link"
                                    href="/news"
                                >
                                    Tin tức
                                </a>
                            </li>

                            <li className="nav-item">
                                <a
                                    className="nav-link"
                                    href="/health-articles"
                                >
                                    Thư viện sức khỏe
                                </a>
                            </li>

                        </ul>
                    </div>
                </div>
            </nav>

            {/* ================= HERO ================= */}

            <section className="hero py-5">
                <div className="container py-3">

                    <div className="row align-items-center">

                        <div className="col-lg-7">

                            <span className="badge bg-light text-success mb-3">
                                CHẨN ĐOÁN HÌNH ẢNH
                            </span>

                            <h1>
                                Kết quả hình ảnh
                            </h1>

                            <p className="lead">
                                Quản lý X-quang, CT, MRI, siêu âm
                                và các kết quả cận lâm sàng.
                            </p>

                        </div>

                        <div className="col-lg-5">

                            <div className="searchbox">

                                <div className="input-group">

                                    <span className="input-group-text border-0 bg-white">
                                        <i className="bi bi-search"></i>
                                    </span>

                                    <input
                                        type="text"
                                        className="form-control border-0"
                                        placeholder="Tìm bệnh nhân, loại hình ảnh..."
                                        value={search}
                                        onChange={(e) =>
                                            setSearch(e.target.value)
                                        }
                                    />

                                </div>

                            </div>

                        </div>

                    </div>

                </div>
            </section>

            {/* ================= MAIN ================= */}

            <main className="container py-5">

                <div className="d-flex justify-content-between align-items-center mb-4">

                    <div>
                        <h2 className="fw-bold">
                            Kết quả chẩn đoán hình ảnh
                        </h2>

                        <p className="text-muted">
                            Tra cứu mô tả và kết luận.
                        </p>
                    </div>

                    <button
                        className="btn btn-med rounded-pill px-4"
                        onClick={() => setShowModal(true)}
                    >
                        <i className="bi bi-plus-lg me-1"></i>
                        Thêm kết quả
                    </button>

                </div>

                {/* ================= CARDS ================= */}

                <div className="row g-4">

                    {loading ? (

                        <div className="col-12 text-center py-5">

                            <div
                                className="spinner-border text-success"
                                role="status"
                            ></div>

                            <p className="mt-3">
                                Đang tải dữ liệu...
                            </p>

                        </div>

                    ) : filteredResults.length === 0 ? (

                        <div className="col-12">

                            <div className="empty-state text-center">

                                <i className="bi bi-image"></i>

                                <h5 className="mt-3">
                                    Không có kết quả hình ảnh
                                </h5>

                                <p className="text-muted">
                                    Không tìm thấy dữ liệu phù hợp.
                                </p>

                            </div>

                        </div>

                    ) : (

                        filteredResults.map((x) => (

                            <div
                                className="col-md-6 col-lg-4"
                                key={x.imagingResultId}
                            >

                                <div className="card imaging-card h-100 shadow-sm border-0">

                                    <div className="card-body">

                                        {/* TYPE + DATE */}

                                        <div className="d-flex justify-content-between mb-3">

                                            <span className="badge bg-primary">
                                                {x.imagingType ||
                                                    "Không xác định"}
                                            </span>

                                            <small className="text-muted">
                                                {formatDate(
                                                    x.resultDate
                                                )}
                                            </small>

                                        </div>

                                        {/* TITLE */}

                                        <h5 className="card-title fw-bold">
                                            {x.imagingType ||
                                                "Kết quả hình ảnh"}
                                        </h5>

                                        {/* PATIENT */}

                                        <p className="mb-2">

                                            <strong>
                                                Bệnh nhân:
                                            </strong>{" "}

                                            BN
                                            {String(
                                                x.patientId ?? ""
                                            ).padStart(3, "0")}

                                        </p>

                                        {/* DESCRIPTION */}

                                        <p className="description">

                                            <strong>
                                                Mô tả:
                                            </strong>

                                            <br />

                                            {x.description ||
                                                "Không có mô tả"}

                                        </p>

                                        {/* CONCLUSION */}

                                        <p className="conclusion">

                                            <strong>
                                                Kết luận:
                                            </strong>

                                            <br />

                                            {x.conclusion ||
                                                "Chưa có kết luận"}

                                        </p>

                                        {/* BUTTON */}

                                        <button
                                            className="btn btn-outline-primary btn-sm"
                                            onClick={() =>
                                                viewImaging(
                                                    x.imagingResultId
                                                )
                                            }
                                        >
                                            <i className="bi bi-eye me-1"></i>
                                            Xem kết quả
                                        </button>

                                    </div>

                                </div>

                            </div>

                        ))

                    )}

                </div>

            </main>

            {/* ================= ADD MODAL ================= */}

            {showModal && (

                <div
                    className="custom-modal-backdrop"
                    onClick={() => setShowModal(false)}
                >

                    <div
                        className="modal-dialog modal-lg"
                        onClick={(e) =>
                            e.stopPropagation()
                        }
                    >

                        <div className="modal-content rounded-4">

                            <form onSubmit={handleSubmit}>

                                <div className="modal-header">

                                    <h5 className="modal-title">
                                        Thêm kết quả hình ảnh
                                    </h5>

                                    <button
                                        type="button"
                                        className="btn-close"
                                        onClick={() =>
                                            setShowModal(false)
                                        }
                                    ></button>

                                </div>

                                <div className="modal-body">

                                    <div className="row g-3">

                                        {/* PATIENT */}

                                        <div className="col-md-6">

                                            <label className="form-label">
                                                Patient ID
                                            </label>

                                            <input
                                                type="number"
                                                name="patientId"
                                                className="form-control"
                                                value={form.patientId}
                                                onChange={handleChange}
                                                required
                                            />

                                        </div>

                                        {/* MEDICAL RECORD */}

                                        <div className="col-md-6">

                                            <label className="form-label">
                                                Medical Record ID
                                            </label>

                                            <input
                                                type="number"
                                                name="medicalRecordId"
                                                className="form-control"
                                                value={
                                                    form.medicalRecordId
                                                }
                                                onChange={handleChange}
                                                required
                                            />

                                        </div>

                                        {/* TYPE */}

                                        <div className="col-md-6">

                                            <label className="form-label">
                                                Loại hình ảnh
                                            </label>

                                            <select
                                                name="imagingType"
                                                className="form-select"
                                                value={
                                                    form.imagingType
                                                }
                                                onChange={handleChange}
                                            >

                                                <option value="X-Ray">
                                                    X-Ray
                                                </option>

                                                <option value="CT">
                                                    CT
                                                </option>

                                                <option value="MRI">
                                                    MRI
                                                </option>

                                                <option value="Siêu âm">
                                                    Siêu âm
                                                </option>

                                            </select>

                                        </div>

                                        {/* DATE */}

                                        <div className="col-md-6">

                                            <label className="form-label">
                                                Ngày
                                            </label>

                                            <input
                                                type="date"
                                                name="resultDate"
                                                className="form-control"
                                                value={
                                                    form.resultDate
                                                }
                                                onChange={handleChange}
                                                required
                                            />

                                        </div>

                                        {/* DESCRIPTION */}

                                        <div className="col-12">

                                            <label className="form-label">
                                                Mô tả
                                            </label>

                                            <textarea
                                                name="description"
                                                className="form-control"
                                                rows="4"
                                                value={
                                                    form.description
                                                }
                                                onChange={handleChange}
                                            ></textarea>

                                        </div>

                                        {/* CONCLUSION */}

                                        <div className="col-12">

                                            <label className="form-label">
                                                Kết luận
                                            </label>

                                            <textarea
                                                name="conclusion"
                                                className="form-control"
                                                rows="4"
                                                value={
                                                    form.conclusion
                                                }
                                                onChange={handleChange}
                                            ></textarea>

                                        </div>

                                        {/* FILE URL */}

                                        <div className="col-12">

                                            <label className="form-label">
                                                File URL
                                            </label>

                                            <input
                                                type="text"
                                                name="fileUrl"
                                                className="form-control"
                                                placeholder="https://..."
                                                value={
                                                    form.fileUrl
                                                }
                                                onChange={handleChange}
                                            />

                                        </div>

                                    </div>

                                </div>

                                <div className="modal-footer">

                                    <button
                                        type="button"
                                        className="btn btn-light"
                                        onClick={() =>
                                            setShowModal(false)
                                        }
                                    >
                                        Hủy
                                    </button>

                                    <button
                                        type="submit"
                                        className="btn btn-med"
                                    >
                                        <i className="bi bi-save me-1"></i>
                                        Lưu
                                    </button>

                                </div>

                            </form>

                        </div>

                    </div>

                </div>

            )}

            {/* ================= DETAIL MODAL ================= */}

            {selectedResult && (

                <div
                    className="custom-modal-backdrop"
                    onClick={() =>
                        setSelectedResult(null)
                    }
                >

                    <div
                        className="modal-dialog modal-lg"
                        onClick={(e) =>
                            e.stopPropagation()
                        }
                    >

                        <div className="modal-content rounded-4">

                            <div className="modal-header">

                                <h5 className="modal-title">
                                    <i className="bi bi-image me-2"></i>
                                    Chi tiết kết quả hình ảnh
                                </h5>

                                <button
                                    className="btn-close"
                                    onClick={() =>
                                        setSelectedResult(null)
                                    }
                                ></button>

                            </div>

                            <div className="modal-body">

                                <div className="row g-3">

                                    <div className="col-md-6">

                                        <div className="detail-box">

                                            <small>
                                                Imaging Result ID
                                            </small>

                                            <strong>
                                                {
                                                    selectedResult.imagingResultId
                                                }
                                            </strong>

                                        </div>

                                    </div>

                                    <div className="col-md-6">

                                        <div className="detail-box">

                                            <small>
                                                Patient ID
                                            </small>

                                            <strong>
                                                BN
                                                {String(
                                                    selectedResult.patientId
                                                ).padStart(3, "0")}
                                            </strong>

                                        </div>

                                    </div>

                                    <div className="col-md-6">

                                        <div className="detail-box">

                                            <small>
                                                Medical Record ID
                                            </small>

                                            <strong>
                                                {
                                                    selectedResult.medicalRecordId
                                                }
                                            </strong>

                                        </div>

                                    </div>

                                    <div className="col-md-6">

                                        <div className="detail-box">

                                            <small>
                                                Loại hình ảnh
                                            </small>

                                            <strong>
                                                {
                                                    selectedResult.imagingType ||
                                                    "Không xác định"
                                                }
                                            </strong>

                                        </div>

                                    </div>

                                    <div className="col-md-6">

                                        <div className="detail-box">

                                            <small>
                                                Ngày
                                            </small>

                                            <strong>
                                                {formatDate(
                                                    selectedResult.resultDate
                                                )}
                                            </strong>

                                        </div>

                                    </div>

                                    <div className="col-12">

                                        <div className="detail-content">

                                            <h6>
                                                Mô tả
                                            </h6>

                                            <p>
                                                {
                                                    selectedResult.description ||
                                                    "Không có mô tả"
                                                }
                                            </p>

                                        </div>

                                    </div>

                                    <div className="col-12">

                                        <div className="detail-content conclusion-box">

                                            <h6>
                                                Kết luận
                                            </h6>

                                            <p>
                                                {
                                                    selectedResult.conclusion ||
                                                    "Chưa có kết luận"
                                                }
                                            </p>

                                        </div>

                                    </div>

                                    <div className="col-12">

                                        <div className="detail-content">

                                            <h6>
                                                File
                                            </h6>

                                            {selectedResult.fileUrl ? (

                                                <a
                                                    href={
                                                        selectedResult.fileUrl
                                                    }
                                                    target="_blank"
                                                    rel="noreferrer"
                                                >
                                                    <i className="bi bi-file-earmark me-1"></i>
                                                    Xem file kết quả
                                                </a>

                                            ) : (

                                                <p className="text-muted mb-0">
                                                    Không có file
                                                </p>

                                            )}

                                        </div>

                                    </div>

                                </div>

                            </div>

                            <div className="modal-footer">

                                <button
                                    className="btn btn-med"
                                    onClick={() =>
                                        setSelectedResult(null)
                                    }
                                >
                                    Đóng
                                </button>

                            </div>

                        </div>

                    </div>

                </div>

            )}

            {/* ================= FOOTER ================= */}

            <footer className="mt-5 py-5">

                <div className="container">

                    <h5>
                        HOSPITAL CARE
                    </h5>

                    <p>
                        Hệ thống quản lý và chăm sóc sức khỏe.
                    </p>

                </div>

            </footer>
        </>
    );
}

export default ImagingResults;