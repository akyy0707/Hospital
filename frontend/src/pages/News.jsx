
import { useEffect, useMemo, useState } from "react";
import "./News.css";

const API_BASE = "http://localhost:5139/api/News";

const categories = [
    "",
    "Tin tức",
    "Sự kiện",
    "Góc người bệnh",
    "Công tác xã hội"
];

function News() {
    const [news, setNews] = useState([]);
    const [search, setSearch] = useState("");
    const [category, setCategory] = useState("");

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [showAddModal, setShowAddModal] = useState(false);
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [selectedNews, setSelectedNews] = useState(null);

    const [form, setForm] = useState({
        title: "",
        authorId: "",
        slug: "",
        summary: "",
        content: "",
        thumbnailUrl: ""
    });

    // =========================
    // GET DANH SÁCH TIN TỨC
    // =========================
    const loadNews = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await fetch(API_BASE);

            if (!response.ok) {
                throw new Error("Không thể tải danh sách tin tức.");
            }

            const data = await response.json();

            setNews(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error(err);
            setError(
                err.message || "Có lỗi xảy ra khi tải tin tức."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadNews();
    }, []);

    // =========================
    // SEARCH + FILTER
    // =========================
    const filteredNews = useMemo(() => {
        const q = search.trim().toLowerCase();

        return news.filter((item) => {
            const matchSearch =
                !q ||
                [
                    item.title,
                    item.summary,
                    item.content,
                    item.slug,
                    item.category
                ]
                    .filter(Boolean)
                    .join(" ")
                    .toLowerCase()
                    .includes(q);

            const matchCategory =
                !category || item.category === category;

            return matchSearch && matchCategory;
        });
    }, [news, search, category]);

    // =========================
    // FORM CHANGE
    // =========================
    const handleChange = (e) => {
        const { name, value } = e.target;

        setForm((prev) => ({
            ...prev,
            [name]: value
        }));
    };

    // =========================
    // POST THÊM TIN TỨC
    // =========================
    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            const payload = {
                title: form.title,
                authorId: Number(form.authorId),
                slug: form.slug,
                summary: form.summary,
                content: form.content,
                thumbnailUrl: form.thumbnailUrl || null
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

                throw new Error(
                    message || "Không thể thêm tin tức."
                );
            }

            alert("Thêm tin tức thành công!");

            setShowAddModal(false);

            setForm({
                title: "",
                authorId: "",
                slug: "",
                summary: "",
                content: "",
                thumbnailUrl: ""
            });

            await loadNews();
        } catch (err) {
            console.error(err);

            alert("Lỗi: " + err.message);
        }
    };

    // =========================
    // GET CHI TIẾT TIN TỨC
    // =========================
    const handleViewNews = async (id) => {
        try {
            const response = await fetch(
                `${API_BASE}/${id}`
            );

            if (!response.ok) {
                throw new Error(
                    "Không tìm thấy tin tức."
                );
            }

            const data = await response.json();

            setSelectedNews(data);
            setShowDetailModal(true);
        } catch (err) {
            console.error(err);

            alert("Không thể tải chi tiết tin tức.");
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
            {/* ================= TOP BAR ================= */}
            <div className="top py-2">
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
                                    className="nav-link"
                                    href="/imaging-results"
                                >
                                    Hình ảnh
                                </a>
                            </li>

                            <li className="nav-item">
                                <a
                                    className="nav-link active"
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
                    <span className="badge bg-light text-success mb-3">
                        THÔNG TIN BỆNH VIỆN
                    </span>

                    <h1>Tin tức & Sự kiện</h1>

                    <p className="lead">
                        Cập nhật tin tức, hoạt động và thông tin
                        mới nhất từ bệnh viện.
                    </p>
                </div>
            </section>

            {/* ================= MAIN ================= */}
            <main className="container py-5">
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
                    <div>
                        <h2 className="fw-bold">
                            Tin nổi bật
                        </h2>

                        <p className="text-muted mb-0">
                            Thông tin mới nhất dành cho người
                            bệnh và cộng đồng.
                        </p>
                    </div>

                    <button
                        className="btn btn-med rounded-pill px-4"
                        onClick={() =>
                            setShowAddModal(true)
                        }
                    >
                        <i className="bi bi-plus-lg me-1"></i>
                        Thêm bài viết
                    </button>
                </div>

                {/* ================= FILTER ================= */}
                <div className="filter p-3 mb-4">
                    <div className="row g-2">
                        <div className="col-md-7">
                            <input
                                type="text"
                                className="form-control"
                                placeholder="Tìm kiếm tin tức..."
                                value={search}
                                onChange={(e) =>
                                    setSearch(e.target.value)
                                }
                            />
                        </div>

                        <div className="col-md-3">
                            <select
                                className="form-select"
                                value={category}
                                onChange={(e) =>
                                    setCategory(e.target.value)
                                }
                            >
                                {categories.map((item) => (
                                    <option
                                        key={item || "all"}
                                        value={item}
                                    >
                                        {item || "Tất cả"}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="col-md-2">
                            <button
                                className="btn btn-outline-success w-100"
                                onClick={() => {
                                    setSearch(search);
                                    setCategory(category);
                                }}
                            >
                                <i className="bi bi-funnel me-1"></i>
                                Lọc
                            </button>
                        </div>
                    </div>
                </div>

                {/* ================= ERROR ================= */}
                {error && (
                    <div className="alert alert-danger">
                        <i className="bi bi-exclamation-triangle me-2"></i>
                        {error}
                    </div>
                )}

                {/* ================= LOADING ================= */}
                {loading && (
                    <div className="text-center py-5">
                        <div
                            className="spinner-border text-success"
                            role="status"
                        ></div>

                        <p className="text-muted mt-3">
                            Đang tải tin tức...
                        </p>
                    </div>
                )}

                {/* ================= EMPTY ================= */}
                {!loading &&
                    filteredNews.length === 0 && (
                        <div className="empty-box text-center py-5">
                            <i className="bi bi-newspaper"></i>

                            <h5 className="mt-3">
                                Không tìm thấy tin tức
                            </h5>

                            <p className="text-muted">
                                Thử thay đổi từ khóa hoặc danh mục.
                            </p>
                        </div>
                    )}

                {/* ================= CARDS ================= */}
                {!loading &&
                    filteredNews.length > 0 && (
                        <div className="row g-4">
                            {filteredNews.map((item) => (
                                <div
                                    className="col-md-6 col-lg-4"
                                    key={item.newsId}
                                >
                                    <article className="card news-card h-100">
                                        <div className="thumb">
                                            {item.thumbnailUrl ? (
                                                <img
                                                    src={
                                                        item.thumbnailUrl
                                                    }
                                                    alt={item.title}
                                                />
                                            ) : (
                                                <i className="bi bi-newspaper"></i>
                                            )}
                                        </div>

                                        <div className="p-4">
                                            <div className="d-flex justify-content-between align-items-center">
                                                <span className="badge badge-soft">
                                                    {item.category ||
                                                        "Tin tức"}
                                                </span>

                                                <small className="text-muted">
                                                    {formatDate(
                                                        item.publishedAt ||
                                                            item.createdAt
                                                    )}
                                                </small>
                                            </div>

                                            <h5 className="mt-3">
                                                {item.title}
                                            </h5>

                                            <p className="text-muted">
                                                {item.summary ||
                                                    "Chưa có nội dung tóm tắt."}
                                            </p>

                                            <button
                                                className="btn btn-link p-0 text-success fw-bold text-decoration-none"
                                                onClick={() =>
                                                    handleViewNews(
                                                        item.newsId
                                                    )
                                                }
                                            >
                                                Đọc tiếp
                                                <i className="bi bi-arrow-right ms-1"></i>
                                            </button>
                                        </div>
                                    </article>
                                </div>
                            ))}
                        </div>
                    )}
            </main>

            {/* ================= ADD MODAL ================= */}
            {showAddModal && (
                <div className="custom-modal">
                    <div
                        className="modal-backdrop-custom"
                        onClick={() =>
                            setShowAddModal(false)
                        }
                    ></div>

                    <div className="custom-modal-dialog modal-lg">
                        <form
                            className="custom-modal-content"
                            onSubmit={handleSubmit}
                        >
                            <div className="modal-header">
                                <h5 className="modal-title">
                                    Thêm tin tức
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
                                    {/* TITLE */}
                                    <div className="col-md-8">
                                        <label className="form-label">
                                            Tiêu đề
                                        </label>

                                        <input
                                            type="text"
                                            name="title"
                                            className="form-control"
                                            value={form.title}
                                            onChange={
                                                handleChange
                                            }
                                            required
                                        />
                                    </div>

                                    {/* AUTHOR */}
                                    <div className="col-md-4">
                                        <label className="form-label">
                                            Author ID
                                        </label>

                                        <input
                                            type="number"
                                            name="authorId"
                                            className="form-control"
                                            value={
                                                form.authorId
                                            }
                                            onChange={
                                                handleChange
                                            }
                                            required
                                        />
                                    </div>

                                    {/* SLUG */}
                                    <div className="col-12">
                                        <label className="form-label">
                                            Slug
                                        </label>

                                        <input
                                            type="text"
                                            name="slug"
                                            className="form-control"
                                            value={form.slug}
                                            onChange={
                                                handleChange
                                            }
                                            required
                                        />
                                    </div>

                                    {/* SUMMARY */}
                                    <div className="col-12">
                                        <label className="form-label">
                                            Tóm tắt
                                        </label>

                                        <textarea
                                            name="summary"
                                            className="form-control"
                                            rows="3"
                                            value={
                                                form.summary
                                            }
                                            onChange={
                                                handleChange
                                            }
                                        ></textarea>
                                    </div>

                                    {/* CONTENT */}
                                    <div className="col-12">
                                        <label className="form-label">
                                            Nội dung
                                        </label>

                                        <textarea
                                            name="content"
                                            className="form-control"
                                            rows="6"
                                            value={
                                                form.content
                                            }
                                            onChange={
                                                handleChange
                                            }
                                            required
                                        ></textarea>
                                    </div>

                                    {/* THUMBNAIL */}
                                    <div className="col-12">
                                        <label className="form-label">
                                            Thumbnail URL
                                        </label>

                                        <input
                                            type="text"
                                            name="thumbnailUrl"
                                            className="form-control"
                                            value={
                                                form.thumbnailUrl
                                            }
                                            onChange={
                                                handleChange
                                            }
                                            placeholder="https://..."
                                        />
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
                                    Lưu
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* ================= DETAIL MODAL ================= */}
            {showDetailModal &&
                selectedNews && (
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
                                        {selectedNews.title}
                                    </h5>

                                    <button
                                        type="button"
                                        className="btn-close"
                                        onClick={() =>
                                            setShowDetailModal(
                                                false
                                            )
                                        }
                                    ></button>
                                </div>

                                <div className="modal-body">
                                    {selectedNews.thumbnailUrl && (
                                        <img
                                            src={
                                                selectedNews.thumbnailUrl
                                            }
                                            alt={
                                                selectedNews.title
                                            }
                                            className="article-detail-image mb-4"
                                        />
                                    )}

                                    <div className="mb-3">
                                        <span className="badge badge-soft me-2">
                                            {selectedNews.category ||
                                                "Tin tức"}
                                        </span>

                                        <small className="text-muted">
                                            {formatDate(
                                                selectedNews.publishedAt ||
                                                    selectedNews.createdAt
                                            )}
                                        </small>
                                    </div>

                                    {selectedNews.summary && (
                                        <div className="summary-box mb-4">
                                            <strong>
                                                Tóm tắt
                                            </strong>

                                            <p className="mb-0 mt-2">
                                                {
                                                    selectedNews.summary
                                                }
                                            </p>
                                        </div>
                                    )}

                                    <h5>Nội dung</h5>

                                    <div className="article-content">
                                        {selectedNews.content}
                                    </div>
                                </div>

                                <div className="modal-footer">
                                    <button
                                        className="btn btn-light"
                                        onClick={() =>
                                            setShowDetailModal(
                                                false
                                            )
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
                    <h5>HOSPITAL CARE</h5>

                    <p className="mb-0">
                        Hệ thống quản lý và chăm sóc sức khỏe.
                    </p>
                </div>
            </footer>
        </>
    );
}

export default News;

