
import { useEffect, useMemo, useState } from "react";
import "./HealthArticles.css";

const API_BASE = "http://localhost:5139/api/HealthArticles";

const categories = ["", "Tim mạch", "Dinh dưỡng", "Hô hấp", "Tiêu hóa"];

function HealthArticles() {
    const [articles, setArticles] = useState([]);
    const [search, setSearch] = useState("");
    const [category, setCategory] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [showAddModal, setShowAddModal] = useState(false);
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [selectedArticle, setSelectedArticle] = useState(null);

    const [form, setForm] = useState({
        title: "",
        category: "Tim mạch",
        slug: "",
        summary: "",
        content: "",
        thumbnailUrl: "",
        authorId: "",
        publishedAt: "",
        isPublished: true
    });

    // =========================
    // GET DANH SÁCH BÀI VIẾT
    // =========================
    const loadArticles = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await fetch(API_BASE);

            if (!response.ok) {
                throw new Error("Không thể tải danh sách bài viết.");
            }

            const data = await response.json();
            setArticles(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error(err);
            setError(err.message || "Có lỗi xảy ra khi tải dữ liệu.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadArticles();
    }, []);

    // =========================
    // SEARCH + FILTER
    // =========================
    const filteredArticles = useMemo(() => {
        const q = search.trim().toLowerCase();

        return articles.filter((article) => {
            const matchSearch =
                !q ||
                [
                    article.title,
                    article.summary,
                    article.content,
                    article.category,
                    article.slug
                ]
                    .filter(Boolean)
                    .join(" ")
                    .toLowerCase()
                    .includes(q);

            const matchCategory =
                !category || article.category === category;

            return matchSearch && matchCategory;
        });
    }, [articles, search, category]);

    // =========================
    // FORM CHANGE
    // =========================
    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;

        setForm((prev) => ({
            ...prev,
            [name]: type === "checkbox" ? checked : value
        }));
    };

    // =========================
    // POST THÊM BÀI VIẾT
    // =========================
    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            const payload = {
                title: form.title,
                category: form.category,
                slug: form.slug,
                summary: form.summary,
                content: form.content,
                thumbnailUrl: form.thumbnailUrl || null,
                authorId: Number(form.authorId),
                publishedAt: form.publishedAt
                    ? new Date(form.publishedAt).toISOString()
                    : null,
                isPublished: form.isPublished
            };

            const response = await fetch(API_BASE, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(payload)
            });

            if (!response.ok) {
                const message = await response.text();
                throw new Error(message || "Không thể thêm bài viết.");
            }

            alert("Thêm bài viết thành công!");

            setShowAddModal(false);

            setForm({
                title: "",
                category: "Tim mạch",
                slug: "",
                summary: "",
                content: "",
                thumbnailUrl: "",
                authorId: "",
                publishedAt: "",
                isPublished: true
            });

            await loadArticles();
        } catch (err) {
            console.error(err);
            alert("Lỗi: " + err.message);
        }
    };

    // =========================
    // GET CHI TIẾT
    // =========================
    const handleViewArticle = async (id) => {
        try {
            const response = await fetch(`${API_BASE}/${id}`);

            if (!response.ok) {
                throw new Error("Không tìm thấy bài viết.");
            }

            const data = await response.json();

            setSelectedArticle(data);
            setShowDetailModal(true);
        } catch (err) {
            console.error(err);
            alert("Không thể tải bài viết.");
        }
    };

    // =========================
    // FORMAT DATE
    // =========================
    const formatDate = (date) => {
        if (!date) return "Chưa cập nhật";

        return new Date(date).toLocaleDateString("vi-VN");
    };

    return (
        <>
            {/* TOP BAR */}
            <div className="top py-2">
                <div className="container d-flex justify-content-between">
                    <span>
                        <i className="bi bi-heart-pulse me-2"></i>
                        Hệ thống Quản lý Bệnh viện
                    </span>

                    <span>Hotline: 1900 0000</span>
                </div>
            </div>

            {/* NAVBAR */}
            <nav className="navbar navbar-expand-lg sticky-top">
                <div className="container">
                    <a className="navbar-brand brand" href="/">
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

                    <div id="nav" className="collapse navbar-collapse">
                        <ul className="navbar-nav ms-auto">
                            <li className="nav-item">
                                <a className="nav-link" href="/">
                                    Trang chủ
                                </a>
                            </li>

                            <li className="nav-item">
                                <a className="nav-link" href="/lab-results">
                                    Xét nghiệm
                                </a>
                            </li>

                            <li className="nav-item">
                                <a className="nav-link" href="/imaging-results">
                                    Hình ảnh
                                </a>
                            </li>

                            <li className="nav-item">
                                <a className="nav-link" href="/news">
                                    Tin tức
                                </a>
                            </li>

                            <li className="nav-item">
                                <a
                                    className="nav-link active"
                                    href="/health-articles"
                                >
                                    Thư viện sức khỏe
                                </a>
                            </li>
                        </ul>
                    </div>
                </div>
            </nav>

            {/* HERO */}
            <section className="hero py-5">
                <div className="container py-3">
                    <div className="row align-items-center">
                        <div className="col-lg-8">
                            <span className="badge bg-light text-success mb-3">
                                THƯ VIỆN SỨC KHỎE
                            </span>

                            <h1>Kiến thức chăm sóc sức khỏe</h1>

                            <p className="lead">
                                Tìm hiểu kiến thức y khoa, bệnh lý, triệu chứng
                                và cách chăm sóc sức khỏe.
                            </p>
                        </div>

                        <div className="col-lg-4">
                            <div className="search-box bg-white rounded-4 p-2">
                                <div className="input-group">
                                    <span className="input-group-text border-0 bg-white">
                                        <i className="bi bi-search"></i>
                                    </span>

                                    <input
                                        type="text"
                                        className="form-control border-0"
                                        placeholder="Tìm bài viết..."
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

            {/* MAIN */}
            <main className="container py-5">
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
                    <div>
                        <h2 className="fw-bold">Bài viết sức khỏe</h2>

                        <p className="text-muted mb-0">
                            Kiến thức y khoa trình bày dễ hiểu cho người bệnh.
                        </p>
                    </div>

                    <button
                        className="btn btn-med rounded-pill px-4"
                        onClick={() => setShowAddModal(true)}
                    >
                        <i className="bi bi-plus-lg me-1"></i>
                        Thêm bài viết
                    </button>
                </div>

                {/* CATEGORY */}
                <div className="d-flex flex-wrap gap-2 mb-4">
                    {categories.map((item) => (
                        <button
                            key={item || "all"}
                            className={`btn btn-sm rounded-pill ${
                                category === item
                                    ? "btn-success"
                                    : "btn-outline-success"
                            }`}
                            onClick={() => setCategory(item)}
                        >
                            {item || "Tất cả"}
                        </button>
                    ))}
                </div>

                {/* ERROR */}
                {error && (
                    <div className="alert alert-danger">
                        <i className="bi bi-exclamation-triangle me-2"></i>
                        {error}
                    </div>
                )}

                {/* LOADING */}
                {loading && (
                    <div className="text-center py-5">
                        <div
                            className="spinner-border text-success"
                            role="status"
                        ></div>

                        <p className="mt-3 text-muted">
                            Đang tải bài viết...
                        </p>
                    </div>
                )}

                {/* EMPTY */}
                {!loading && filteredArticles.length === 0 && (
                    <div className="empty-box text-center py-5">
                        <i className="bi bi-journal-x"></i>

                        <h5 className="mt-3">
                            Không tìm thấy bài viết
                        </h5>

                        <p className="text-muted">
                            Thử tìm kiếm với từ khóa hoặc danh mục khác.
                        </p>
                    </div>
                )}

                {/* CARDS */}
                {!loading && filteredArticles.length > 0 && (
                    <div className="row g-4">
                        {filteredArticles.map((article) => (
                            <div
                                className="col-md-6 col-lg-4"
                                key={article.articleId}
                            >
                                <article className="card health-card h-100">
                                    <div className="thumb">
                                        {article.thumbnailUrl ? (
                                            <img
                                                src={article.thumbnailUrl}
                                                alt={article.title}
                                            />
                                        ) : (
                                            <i className="bi bi-heart-pulse"></i>
                                        )}
                                    </div>

                                    <div className="p-4">
                                        <div className="d-flex justify-content-between align-items-center">
                                            <span className="badge badge-soft">
                                                {article.category ||
                                                    "Sức khỏe"}
                                            </span>

                                            <small className="text-muted">
                                                {formatDate(
                                                    article.publishedAt ||
                                                        article.createdAt
                                                )}
                                            </small>
                                        </div>

                                        <h5 className="mt-3">
                                            {article.title}
                                        </h5>

                                        <p className="text-muted">
                                            {article.summary ||
                                                "Chưa có nội dung tóm tắt."}
                                        </p>

                                        <button
                                            className="btn btn-link p-0 text-success fw-bold text-decoration-none"
                                            onClick={() =>
                                                handleViewArticle(
                                                    article.articleId
                                                )
                                            }
                                        >
                                            Xem bài viết
                                            <i className="bi bi-arrow-right ms-1"></i>
                                        </button>
                                    </div>
                                </article>
                            </div>
                        ))}
                    </div>
                )}
            </main>

            {/* ADD MODAL */}
            {showAddModal && (
                <div className="custom-modal">
                    <div
                        className="modal-backdrop-custom"
                        onClick={() => setShowAddModal(false)}
                    ></div>

                    <div className="custom-modal-dialog modal-lg">
                        <form
                            className="custom-modal-content"
                            onSubmit={handleSubmit}
                        >
                            <div className="modal-header">
                                <h5 className="modal-title">
                                    Thêm bài viết sức khỏe
                                </h5>

                                <button
                                    type="button"
                                    className="btn-close"
                                    onClick={() =>
                                        setShowAddModal(false)
                                    }
                                ></button>
                            </div>

                            <div className="modal-body">
                                <div className="row g-3">
                                    <div className="col-md-8">
                                        <label className="form-label">
                                            Tiêu đề
                                        </label>

                                        <input
                                            type="text"
                                            name="title"
                                            className="form-control"
                                            value={form.title}
                                            onChange={handleChange}
                                            required
                                        />
                                    </div>

                                    <div className="col-md-4">
                                        <label className="form-label">
                                            Danh mục
                                        </label>

                                        <select
                                            name="category"
                                            className="form-select"
                                            value={form.category}
                                            onChange={handleChange}
                                        >
                                            <option>Tim mạch</option>
                                            <option>Dinh dưỡng</option>
                                            <option>Hô hấp</option>
                                            <option>Tiêu hóa</option>
                                        </select>
                                    </div>

                                    <div className="col-12">
                                        <label className="form-label">
                                            Slug
                                        </label>

                                        <input
                                            type="text"
                                            name="slug"
                                            className="form-control"
                                            value={form.slug}
                                            onChange={handleChange}
                                            required
                                        />
                                    </div>

                                    <div className="col-12">
                                        <label className="form-label">
                                            Tóm tắt
                                        </label>

                                        <textarea
                                            name="summary"
                                            className="form-control"
                                            rows="3"
                                            value={form.summary}
                                            onChange={handleChange}
                                        ></textarea>
                                    </div>

                                    <div className="col-12">
                                        <label className="form-label">
                                            Nội dung
                                        </label>

                                        <textarea
                                            name="content"
                                            className="form-control"
                                            rows="6"
                                            value={form.content}
                                            onChange={handleChange}
                                            required
                                        ></textarea>
                                    </div>

                                    <div className="col-md-8">
                                        <label className="form-label">
                                            Thumbnail URL
                                        </label>

                                        <input
                                            type="text"
                                            name="thumbnailUrl"
                                            className="form-control"
                                            value={form.thumbnailUrl}
                                            onChange={handleChange}
                                            placeholder="https://..."
                                        />
                                    </div>

                                    <div className="col-md-4">
                                        <label className="form-label">
                                            Author ID
                                        </label>

                                        <input
                                            type="number"
                                            name="authorId"
                                            className="form-control"
                                            value={form.authorId}
                                            onChange={handleChange}
                                            required
                                        />
                                    </div>

                                    <div className="col-md-8">
                                        <label className="form-label">
                                            Ngày đăng
                                        </label>

                                        <input
                                            type="datetime-local"
                                            name="publishedAt"
                                            className="form-control"
                                            value={form.publishedAt}
                                            onChange={handleChange}
                                        />
                                    </div>

                                    <div className="col-md-4 d-flex align-items-end">
                                        <div className="form-check mb-2">
                                            <input
                                                type="checkbox"
                                                name="isPublished"
                                                className="form-check-input"
                                                id="isPublished"
                                                checked={
                                                    form.isPublished
                                                }
                                                onChange={handleChange}
                                            />

                                            <label
                                                className="form-check-label"
                                                htmlFor="isPublished"
                                            >
                                                Công khai bài viết
                                            </label>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="modal-footer">
                                <button
                                    type="button"
                                    className="btn btn-light"
                                    onClick={() =>
                                        setShowAddModal(false)
                                    }
                                >
                                    Hủy
                                </button>

                                <button
                                    type="submit"
                                    className="btn btn-med"
                                >
                                    <i className="bi bi-check-lg me-1"></i>
                                    Lưu bài viết
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* DETAIL MODAL */}
            {showDetailModal && selectedArticle && (
                <div className="custom-modal">
                    <div
                        className="modal-backdrop-custom"
                        onClick={() =>
                            setShowDetailModal(false)
                        }
                    ></div>

                    <div className="custom-modal-dialog modal-lg">
                        <div className="custom-modal-content">
                            <div className="modal-header">
                                <h5 className="modal-title">
                                    {selectedArticle.title}
                                </h5>

                                <button
                                    type="button"
                                    className="btn-close"
                                    onClick={() =>
                                        setShowDetailModal(false)
                                    }
                                ></button>
                            </div>

                            <div className="modal-body">
                                {selectedArticle.thumbnailUrl && (
                                    <img
                                        src={
                                            selectedArticle.thumbnailUrl
                                        }
                                        alt={selectedArticle.title}
                                        className="article-detail-image mb-4"
                                    />
                                )}

                                <div className="mb-3">
                                    <span className="badge badge-soft me-2">
                                        {selectedArticle.category ||
                                            "Sức khỏe"}
                                    </span>

                                    <small className="text-muted">
                                        {formatDate(
                                            selectedArticle.publishedAt ||
                                                selectedArticle.createdAt
                                        )}
                                    </small>
                                </div>

                                {selectedArticle.summary && (
                                    <div className="summary-box mb-4">
                                        <strong>Tóm tắt</strong>
                                        <p className="mb-0 mt-2">
                                            {selectedArticle.summary}
                                        </p>
                                    </div>
                                )}

                                <h5>Nội dung</h5>

                                <div className="article-content">
                                    {selectedArticle.content}
                                </div>
                            </div>

                            <div className="modal-footer">
                                <button
                                    className="btn btn-light"
                                    onClick={() =>
                                        setShowDetailModal(false)
                                    }
                                >
                                    Đóng
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* FOOTER */}
            <footer className="mt-5 py-5">
                <div className="container">
                    <h5>HOSPITAL CARE</h5>

                    <p className="mb-0">
                        Hệ thống quản lý và chăm sóc sức khỏe.
                    </p>
                </div>
            </footer>
        </>
    );
}

export default HealthArticles;
