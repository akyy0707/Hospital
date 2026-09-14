import { useEffect, useMemo, useState } from "react";
import "./LabResults.css";
const API_BASE = "http://localhost:5139/api/LabResults";

function LabResults() {
    const [allData, setAllData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);

    const [search, setSearch] = useState("");
    const [patientFilter, setPatientFilter] = useState("");
    const [dateFilter, setDateFilter] = useState("");
    const [typeFilter, setTypeFilter] = useState("");

    const [selectedLab, setSelectedLab] = useState(null);
    const [showAddModal, setShowAddModal] = useState(false);

    const [saving, setSaving] = useState(false);

    const [form, setForm] = useState({
        patientId: "",
        medicalRecordId: "",
        testName: "",
        result: "",
        unit: "",
        referenceRange: "",
        resultDate: "",
        conclusion: "",
    });

    // =========================================
    // LOAD DATA
    // =========================================

    const loadLabResults = async () => {
        try {
            setLoading(true);
            setError(false);

            const response = await fetch(API_BASE);

            if (!response.ok) {
                throw new Error("API Error");
            }

            const data = await response.json();

            setAllData(data);
        } catch (err) {
            console.error(err);
            setError(true);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadLabResults();
    }, []);

    // =========================================
    // FILTER + SEARCH
    // =========================================

    const filteredData = useMemo(() => {
        return allData.filter((x) => {
            const keyword = search.trim().toLowerCase();

            const searchText = `
                LAB${x.labResultId}
                BN${x.patientId}
                ${x.testName ?? ""}
                ${x.result ?? ""}
                ${x.conclusion ?? ""}
            `.toLowerCase();

            const searchMatch =
                !keyword || searchText.includes(keyword);

            const patient = patientFilter
                .trim()
                .toLowerCase();

            const patientCode =
                `bn${String(x.patientId).padStart(3, "0")}`;

            const patientMatch =
                !patient ||
                patientCode.includes(patient) ||
                String(x.patientId).includes(patient);

            const resultDate = x.resultDate
                ? x.resultDate.slice(0, 10)
                : "";

            const dateMatch =
                !dateFilter ||
                resultDate === dateFilter;

            const typeMatch =
                !typeFilter ||
                (x.testName ?? "")
                    .toLowerCase()
                    .includes(typeFilter.toLowerCase());

            return (
                searchMatch &&
                patientMatch &&
                dateMatch &&
                typeMatch
            );
        });
    }, [
        allData,
        search,
        patientFilter,
        dateFilter,
        typeFilter,
    ]);

    // =========================================
    // STATISTICS
    // =========================================

    const totalCount = allData.length;

    const patientCount = new Set(
        allData.map((x) => x.patientId)
    ).size;

    const today = new Date()
        .toISOString()
        .slice(0, 10);

    const todayCount = allData.filter(
        (x) =>
            x.resultDate &&
            x.resultDate.slice(0, 10) === today
    ).length;

    // =========================================
    // VIEW DETAIL
    // =========================================

    const viewLab = async (id) => {
        try {
            const response =
                await fetch(`${API_BASE}/${id}`);

            if (!response.ok) {
                throw new Error();
            }

            const data = await response.json();

            setSelectedLab(data);
        } catch (err) {
            console.error(err);
            alert(
                "Không thể lấy thông tin xét nghiệm."
            );
        }
    };

    // =========================================
    // FORM
    // =========================================

    const handleChange = (e) => {
        const { name, value } = e.target;

        setForm((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    // =========================================
    // SAVE
    // =========================================

    const handleSave = async () => {
        const {
            patientId,
            medicalRecordId,
            testName,
            result,
            resultDate,
        } = form;

        if (
            !patientId ||
            !medicalRecordId ||
            !testName ||
            !result ||
            !resultDate
        ) {
            alert(
                "Vui lòng nhập đầy đủ các trường bắt buộc."
            );

            return;
        }

        const data = {
            medicalRecordId: Number(
                medicalRecordId
            ),

            patientId: Number(patientId),

            testName: testName.trim(),

            result: result.trim(),

            unit:
                form.unit.trim() || null,

            referenceRange:
                form.referenceRange.trim() || null,

            conclusion:
                form.conclusion.trim() || null,

            resultDate:
                resultDate + "T00:00:00",

            fileUrl: null,
        };

        try {
            setSaving(true);

            const response = await fetch(
                API_BASE,
                {
                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json",
                    },

                    body: JSON.stringify(data),
                }
            );

            if (!response.ok) {
                const errorText =
                    await response.text();

                console.error(errorText);

                throw new Error(
                    "Không thể thêm kết quả"
                );
            }

            alert(
                "Thêm kết quả xét nghiệm thành công!"
            );

            setShowAddModal(false);

            setForm({
                patientId: "",
                medicalRecordId: "",
                testName: "",
                result: "",
                unit: "",
                referenceRange: "",
                resultDate: "",
                conclusion: "",
            });

            await loadLabResults();
        } catch (err) {
            console.error(err);

            alert(
                "Không thể thêm kết quả.\n" +
                "Hãy kiểm tra Patient ID và Medical Record ID."
            );
        } finally {
            setSaving(false);
        }
    };

    // =========================================
    // DATE
    // =========================================

    const formatDate = (date) => {
        if (!date) return "";

        return new Date(date)
            .toLocaleDateString("vi-VN");
    };

    return (
        <div className="hospital-page">

            {/* ================= TOP BAR ================= */}

            <div className="top py-2">
                <div className="container d-flex justify-content-between">
                    <span>
                        <i className="bi bi-heart-pulse me-1"></i>
                        Hệ thống Quản lý Bệnh viện
                    </span>

                    <span>
                        <i className="bi bi-telephone me-1"></i>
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
                                    className="nav-link active"
                                    href="/lab-results"
                                >
                                    Xét nghiệm
                                </a>
                            </li>

                            <li className="nav-item">
                                <a
                                    className="nav-link"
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

                <div className="container py-4">

                    <div className="row align-items-center g-4">

                        <div className="col-lg-7">

                            <div className="hero-icon">
                                <i className="bi bi-droplet-half"></i>
                            </div>

                            <span className="badge bg-light text-success mb-3">
                                CẬN LÂM SÀNG
                            </span>

                            <h1>
                                Kết quả xét nghiệm
                            </h1>

                            <p className="lead mb-0">
                                Tra cứu và quản lý kết quả xét nghiệm
                                của người bệnh một cách nhanh chóng.
                            </p>

                        </div>

                        <div className="col-lg-5">

                            <div className="searchbox">

                                <div className="input-group">

                                    <span className="input-group-text border-0 bg-white">
                                        <i className="bi bi-search"></i>
                                    </span>

                                    <input
                                        value={search}
                                        onChange={(e) =>
                                            setSearch(
                                                e.target.value
                                            )
                                        }
                                        className="form-control border-0"
                                        placeholder="Tìm mã xét nghiệm, bệnh nhân..."
                                    />

                                </div>

                            </div>

                        </div>

                    </div>

                </div>

            </section>


            {/* ================= MAIN ================= */}

            <main className="container py-5">

                {/* HEADER */}

                <div className="d-flex justify-content-between align-items-center mb-4">

                    <div>

                        <h2 className="section-title">
                            Danh sách kết quả
                        </h2>

                        <p className="section-subtitle">
                            Theo dõi các chỉ số và kết luận xét nghiệm.
                        </p>

                    </div>

                    <button
                        className="btn btn-med rounded-pill px-4 py-2"
                        onClick={() =>
                            setShowAddModal(true)
                        }
                    >
                        <i className="bi bi-plus-lg me-1"></i>
                        Thêm kết quả
                    </button>

                </div>


                {/* ================= STATISTICS ================= */}

                <div className="row g-3 mb-4">

                    <div className="col-md-4">

                        <div className="stat-card">

                            <div className="stat-icon">
                                <i className="bi bi-file-medical"></i>
                            </div>

                            <div className="stat-number">
                                {totalCount}
                            </div>

                            <div className="stat-label">
                                Tổng số kết quả
                            </div>

                        </div>

                    </div>


                    <div className="col-md-4">

                        <div className="stat-card">

                            <div className="stat-icon">
                                <i className="bi bi-person-vcard"></i>
                            </div>

                            <div className="stat-number">
                                {patientCount}
                            </div>

                            <div className="stat-label">
                                Bệnh nhân
                            </div>

                        </div>

                    </div>


                    <div className="col-md-4">

                        <div className="stat-card">

                            <div className="stat-icon">
                                <i className="bi bi-calendar-check"></i>
                            </div>

                            <div className="stat-number">
                                {todayCount}
                            </div>

                            <div className="stat-label">
                                Kết quả hôm nay
                            </div>

                        </div>

                    </div>

                </div>


                {/* ================= FILTER ================= */}

                <div className="filter p-4 mb-4">

                    <div className="d-flex align-items-center mb-3">

                        <i className="bi bi-funnel text-success fs-5 me-2"></i>

                        <span className="filter-title">
                            Bộ lọc tìm kiếm
                        </span>

                    </div>

                    <div className="row g-3">

                        <div className="col-md-4">

                            <label className="form-label">
                                Mã bệnh nhân
                            </label>

                            <input
                                value={patientFilter}
                                onChange={(e) =>
                                    setPatientFilter(
                                        e.target.value
                                    )
                                }
                                className="form-control"
                                placeholder="Ví dụ: BN001"
                            />

                        </div>


                        <div className="col-md-3">

                            <label className="form-label">
                                Ngày xét nghiệm
                            </label>

                            <input
                                type="date"
                                value={dateFilter}
                                onChange={(e) =>
                                    setDateFilter(
                                        e.target.value
                                    )
                                }
                                className="form-control"
                            />

                        </div>


                        <div className="col-md-3">

                            <label className="form-label">
                                Loại xét nghiệm
                            </label>

                            <select
                                value={typeFilter}
                                onChange={(e) =>
                                    setTypeFilter(
                                        e.target.value
                                    )
                                }
                                className="form-select"
                            >

                                <option value="">
                                    Tất cả loại xét nghiệm
                                </option>

                                <option value="Huyết học">
                                    Huyết học
                                </option>

                                <option value="Sinh hóa">
                                    Sinh hóa
                                </option>

                                <option value="Miễn dịch">
                                    Miễn dịch
                                </option>

                                <option value="Vi sinh">
                                    Vi sinh
                                </option>

                            </select>

                        </div>


                        <div className="col-md-2 d-flex align-items-end">

                            <button
                                className="btn btn-outline-success w-100"
                                onClick={() => {
                                    setPatientFilter("");
                                    setDateFilter("");
                                    setTypeFilter("");
                                }}
                            >
                                <i className="bi bi-arrow-clockwise me-1"></i>
                                Đặt lại
                            </button>

                        </div>

                    </div>

                </div>


                {/* ================= TABLE ================= */}

                <div className="table-card">

                    <div className="table-responsive">

                        <table className="table align-middle">

                            <thead>

                                <tr>
                                    <th>Mã</th>
                                    <th>Bệnh nhân</th>
                                    <th>Xét nghiệm</th>
                                    <th>Kết quả</th>
                                    <th>Đơn vị</th>
                                    <th>Tham chiếu</th>
                                    <th>Kết luận</th>
                                    <th>Ngày</th>
                                    <th></th>
                                </tr>

                            </thead>

                            <tbody>

                                {/* LOADING */}

                                {loading && (
                                    <tr>
                                        <td
                                            colSpan="9"
                                            className="text-center py-5"
                                        >
                                            <div className="spinner-border text-success"></div>

                                            <div className="mt-2 text-muted">
                                                Đang tải dữ liệu...
                                            </div>
                                        </td>
                                    </tr>
                                )}


                                {/* ERROR */}

                                {!loading && error && (
                                    <tr>
                                        <td
                                            colSpan="9"
                                            className="text-center text-danger py-5"
                                        >
                                            <i className="bi bi-exclamation-circle fs-2"></i>

                                            <div className="mt-2">
                                                Không thể kết nối Backend
                                            </div>

                                            <button
                                                className="btn btn-outline-danger mt-3"
                                                onClick={
                                                    loadLabResults
                                                }
                                            >
                                                Thử lại
                                            </button>
                                        </td>
                                    </tr>
                                )}


                                {/* EMPTY */}

                                {!loading &&
                                    !error &&
                                    filteredData.length === 0 && (
                                        <tr>
                                            <td
                                                colSpan="9"
                                                className="text-center py-5"
                                            >
                                                <div className="empty-icon">
                                                    <i className="bi bi-clipboard-x"></i>
                                                </div>

                                                <div className="fw-bold">
                                                    Không tìm thấy kết quả
                                                </div>

                                                <div className="text-muted small">
                                                    Thử thay đổi điều kiện tìm kiếm
                                                </div>
                                            </td>
                                        </tr>
                                    )}


                                {/* DATA */}

                                {!loading &&
                                    !error &&
                                    filteredData.map((x) => (
                                        <tr key={x.labResultId}>

                                            <td>
                                                <span className="lab-code">
                                                    LAB
                                                    {String(
                                                        x.labResultId
                                                    ).padStart(3, "0")}
                                                </span>
                                            </td>


                                            <td>
                                                <span className="patient-code">
                                                    <i className="bi bi-person"></i>

                                                    BN
                                                    {String(
                                                        x.patientId
                                                    ).padStart(3, "0")}
                                                </span>
                                            </td>


                                            <td>
                                                <strong>
                                                    {x.testName ?? ""}
                                                </strong>
                                            </td>


                                            <td>
                                                <span className="result-value">
                                                    {x.result ?? ""}
                                                </span>
                                            </td>


                                            <td>
                                                {x.unit ?? "—"}
                                            </td>


                                            <td>
                                                {x.referenceRange ?? "—"}
                                            </td>


                                            <td>
                                                <span className="badge-normal">
                                                    {x.conclusion ??
                                                        "Chưa có"}
                                                </span>
                                            </td>


                                            <td>
                                                <span className="date-text">
                                                    <i className="bi bi-calendar3 me-1"></i>

                                                    {formatDate(
                                                        x.resultDate
                                                    )}
                                                </span>
                                            </td>


                                            <td>
                                                <button
                                                    className="btn-view"
                                                    title="Xem chi tiết"
                                                    onClick={() =>
                                                        viewLab(
                                                            x.labResultId
                                                        )
                                                    }
                                                >
                                                    <i className="bi bi-eye"></i>
                                                </button>
                                            </td>

                                        </tr>
                                    ))}

                            </tbody>

                        </table>

                    </div>

                </div>

            </main>


            {/* ================= FOOTER ================= */}

            <footer className="mt-5 py-5">

                <div className="container">

                    <div className="row g-4">

                        <div className="col-md-6">

                            <h5>
                                <i className="bi bi-hospital me-2"></i>
                                HOSPITAL CARE
                            </h5>

                            <p className="mb-0">
                                Hệ thống quản lý và chăm sóc sức khỏe.
                            </p>

                        </div>

                        <div className="col-md-6">

                            <h6>
                                Liên hệ
                            </h6>

                            <p className="mb-0">
                                TP. Hồ Chí Minh · Hotline 1900 0000
                            </p>

                        </div>

                    </div>

                </div>

            </footer>


            {/* ================= DETAIL MODAL ================= */}

            {selectedLab && (
                <div
                    className="modal fade show d-block"
                    tabIndex="-1"
                    style={{
                        backgroundColor:
                            "rgba(0,0,0,.5)",
                    }}
                >

                    <div className="modal-dialog modal-lg modal-dialog-centered">

                        <div className="modal-content">

                            <div className="modal-header">

                                <div>
                                    <h5 className="mb-1">
                                        <i className="bi bi-file-medical me-2"></i>
                                        Chi tiết xét nghiệm
                                    </h5>

                                    <small>
                                        Thông tin kết quả xét nghiệm
                                    </small>
                                </div>

                                <button
                                    className="btn-close"
                                    onClick={() =>
                                        setSelectedLab(null)
                                    }
                                ></button>

                            </div>

                            <div className="modal-body">

                                <div className="row g-3">

                                    <div className="col-md-6">
                                        <label className="form-label">
                                            Mã xét nghiệm
                                        </label>

                                        <div className="form-control bg-light">
                                            LAB
                                            {String(
                                                selectedLab.labResultId
                                            ).padStart(3, "0")}
                                        </div>
                                    </div>


                                    <div className="col-md-6">
                                        <label className="form-label">
                                            Bệnh nhân
                                        </label>

                                        <div className="form-control bg-light">
                                            BN
                                            {String(
                                                selectedLab.patientId
                                            ).padStart(3, "0")}
                                        </div>
                                    </div>


                                    <div className="col-md-6">
                                        <label className="form-label">
                                            Medical Record ID
                                        </label>

                                        <div className="form-control bg-light">
                                            {selectedLab.medicalRecordId}
                                        </div>
                                    </div>


                                    <div className="col-md-6">
                                        <label className="form-label">
                                            Tên xét nghiệm
                                        </label>

                                        <div className="form-control bg-light">
                                            {selectedLab.testName}
                                        </div>
                                    </div>


                                    <div className="col-md-4">
                                        <label className="form-label">
                                            Kết quả
                                        </label>

                                        <div className="form-control bg-light">
                                            {selectedLab.result}
                                        </div>
                                    </div>


                                    <div className="col-md-4">
                                        <label className="form-label">
                                            Đơn vị
                                        </label>

                                        <div className="form-control bg-light">
                                            {selectedLab.unit ?? "—"}
                                        </div>
                                    </div>


                                    <div className="col-md-4">
                                        <label className="form-label">
                                            Tham chiếu
                                        </label>

                                        <div className="form-control bg-light">
                                            {selectedLab.referenceRange ??
                                                "—"}
                                        </div>
                                    </div>


                                    <div className="col-md-6">
                                        <label className="form-label">
                                            Ngày xét nghiệm
                                        </label>

                                        <div className="form-control bg-light">
                                            {formatDate(
                                                selectedLab.resultDate
                                            )}
                                        </div>
                                    </div>


                                    <div className="col-12">
                                        <label className="form-label">
                                            Kết luận
                                        </label>

                                        <div className="form-control bg-light">
                                            {selectedLab.conclusion ??
                                                "Chưa có"}
                                        </div>
                                    </div>

                                </div>

                            </div>

                            <div className="modal-footer">

                                <button
                                    className="btn btn-light"
                                    onClick={() =>
                                        setSelectedLab(null)
                                    }
                                >
                                    Đóng
                                </button>

                            </div>

                        </div>

                    </div>

                </div>
            )}


            {/* ================= ADD MODAL ================= */}

            {showAddModal && (
                <div
                    className="modal fade show d-block"
                    tabIndex="-1"
                    style={{
                        backgroundColor:
                            "rgba(0,0,0,.5)",
                    }}
                >

                    <div className="modal-dialog modal-lg modal-dialog-centered">

                        <div className="modal-content">

                            <div className="modal-header">

                                <div>
                                    <h5 className="mb-1">
                                        <i className="bi bi-plus-circle me-2"></i>
                                        Thêm kết quả xét nghiệm
                                    </h5>

                                    <small>
                                        Nhập thông tin kết quả xét nghiệm
                                    </small>
                                </div>

                                <button
                                    className="btn-close"
                                    onClick={() =>
                                        setShowAddModal(false)
                                    }
                                ></button>

                            </div>


                            <div className="modal-body">

                                <div className="row g-3">

                                    <div className="col-md-6">

                                        <label className="form-label">
                                            Patient ID *
                                        </label>

                                        <input
                                            name="patientId"
                                            type="number"
                                            value={
                                                form.patientId
                                            }
                                            onChange={
                                                handleChange
                                            }
                                            className="form-control"
                                            placeholder="Ví dụ: 1"
                                        />

                                    </div>


                                    <div className="col-md-6">

                                        <label className="form-label">
                                            Medical Record ID *
                                        </label>

                                        <input
                                            name="medicalRecordId"
                                            type="number"
                                            value={
                                                form.medicalRecordId
                                            }
                                            onChange={
                                                handleChange
                                            }
                                            className="form-control"
                                            placeholder="Ví dụ: 1"
                                        />

                                    </div>


                                    <div className="col-md-6">

                                        <label className="form-label">
                                            Tên xét nghiệm *
                                        </label>

                                        <input
                                            name="testName"
                                            value={
                                                form.testName
                                            }
                                            onChange={
                                                handleChange
                                            }
                                            className="form-control"
                                            placeholder="Ví dụ: Công thức máu"
                                        />

                                    </div>


                                    <div className="col-md-6">

                                        <label className="form-label">
                                            Kết quả *
                                        </label>

                                        <input
                                            name="result"
                                            value={
                                                form.result
                                            }
                                            onChange={
                                                handleChange
                                            }
                                            className="form-control"
                                            placeholder="Ví dụ: Bình thường"
                                        />

                                    </div>


                                    <div className="col-md-4">

                                        <label className="form-label">
                                            Đơn vị
                                        </label>

                                        <input
                                            name="unit"
                                            value={
                                                form.unit
                                            }
                                            onChange={
                                                handleChange
                                            }
                                            className="form-control"
                                            placeholder="Ví dụ: mmol/L"
                                        />

                                    </div>


                                    <div className="col-md-4">

                                        <label className="form-label">
                                            Khoảng tham chiếu
                                        </label>

                                        <input
                                            name="referenceRange"
                                            value={
                                                form.referenceRange
                                            }
                                            onChange={
                                                handleChange
                                            }
                                            className="form-control"
                                            placeholder="Ví dụ: 3.9 - 5.6"
                                        />

                                    </div>


                                    <div className="col-md-4">

                                        <label className="form-label">
                                            Ngày *
                                        </label>

                                        <input
                                            name="resultDate"
                                            type="date"
                                            value={
                                                form.resultDate
                                            }
                                            onChange={
                                                handleChange
                                            }
                                            className="form-control"
                                        />

                                    </div>


                                    <div className="col-12">

                                        <label className="form-label">
                                            Kết luận
                                        </label>

                                        <textarea
                                            name="conclusion"
                                            value={
                                                form.conclusion
                                            }
                                            onChange={
                                                handleChange
                                            }
                                            className="form-control"
                                            rows="3"
                                            placeholder="Nhập kết luận xét nghiệm..."
                                        ></textarea>

                                    </div>

                                </div>

                            </div>


                            <div className="modal-footer">

                                <button
                                    className="btn btn-light"
                                    disabled={saving}
                                    onClick={() =>
                                        setShowAddModal(false)
                                    }
                                >
                                    Hủy
                                </button>

                                <button
                                    className="btn btn-med px-4"
                                    disabled={saving}
                                    onClick={
                                        handleSave
                                    }
                                >

                                    {saving ? (
                                        <>
                                            <span className="spinner-border spinner-border-sm me-1"></span>
                                            Đang lưu...
                                        </>
                                    ) : (
                                        <>
                                            <i className="bi bi-check-lg me-1"></i>
                                            Lưu kết quả
                                        </>
                                    )}

                                </button>

                            </div>

                        </div>

                    </div>

                </div>
            )}

        </div>
    );
}

export default LabResults;