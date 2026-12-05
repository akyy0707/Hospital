
import { useEffect, useMemo, useState } from "react";
import contentService from "../services/contentService";
import "./News.css";
import AppSelect from "../components/AppSelect";
import ContentAdminTable from "../components/content/ContentAdminTable";
import Pagination from "../components/Pagination";
import { PERMISSIONS, hasPermission } from "../utils/permissions";

const PAGE_SIZE = 6;

const categories = [
    "",
    "Tin tức",
    "Sự kiện",
    "Góc người bệnh",
    "Công tác xã hội"
];

function News() {
    // Người có quyền đăng bài thấy bản nháp và nút thêm/sửa/xóa.
    const [isAdmin] = useState(() => hasPermission(PERMISSIONS.CONTENT_MANAGE));
    const [news, setNews] = useState([]);
    const [search, setSearch] = useState("");
    const [category, setCategory] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(PAGE_SIZE);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [showAddModal, setShowAddModal] = useState(false);
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [selectedNews, setSelectedNews] = useState(null);
    const [editingNewsId, setEditingNewsId] = useState(null);

    const [form, setForm] = useState({
        title: "",
        slug: "",
        summary: "",
        content: "",
        thumbnailUrl: "",
        category: "Tin tức",
        isPublished: false
    });

    // =========================
    // GET DANH SÁCH TIN TỨC
    // =========================
    const loadNews = async () => {
        try {
            setLoading(true);
            setError("");

            const data = await contentService.getNews(isAdmin);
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
        let isCurrent = true;
        contentService.getNews(isAdmin)
            .then((data) => {
                if (isCurrent) setNews(Array.isArray(data) ? data : []);
            })
            .catch((err) => {
                if (isCurrent) setError(err.message || "Có lỗi xảy ra khi tải tin tức.");
            })
            .finally(() => {
                if (isCurrent) setLoading(false);
            });

        return () => {
            isCurrent = false;
        };
    }, [isAdmin]);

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
    const totalPages = Math.max(1, Math.ceil(filteredNews.length / pageSize));
    const displayPage = Math.min(currentPage, Math.max(totalPages, 1));
    const pageNews = filteredNews.slice(
        (displayPage - 1) * pageSize,
        displayPage * pageSize
    );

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
    // POST THÊM TIN TỨC
    // =========================
    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            await contentService.saveNews(editingNewsId, {
                ...form,
                title: form.title.trim(),
                slug: form.slug.trim(),
                summary: form.summary.trim() || null,
                content: form.content.trim(),
                thumbnailUrl: form.thumbnailUrl.trim() || null
            });

            setShowAddModal(false);
            setEditingNewsId(null);

            setForm({
                title: "",
                slug: "",
                summary: "",
                content: "",
                thumbnailUrl: "",
                category: "Tin tức",
                isPublished: false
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
            const data = await contentService.getNewsById(id);
            setSelectedNews(data);
            setShowDetailModal(true);
        } catch (err) {
            console.error(err);

            alert("Không thể tải chi tiết tin tức.");
        }
    };

    const editNews = (item) => {
        setEditingNewsId(item.newsId);
        setForm({
            title: item.title || "",
            slug: item.slug || "",
            summary: item.summary || "",
            content: item.content || "",
            thumbnailUrl: item.thumbnailUrl || "",
            category: item.category || "Tin tức",
            isPublished: Boolean(item.isPublished)
        });
        setShowAddModal(true);
    };

    const deleteNews = async (id) => {
        if (!window.confirm("Bạn có chắc muốn xóa tin tức này?")) return;
        try {
            await contentService.deleteNews(id);
            await loadNews();
        } catch (err) {
            setError(err.message || "Không thể xóa tin tức.");
        }
    };

    // =========================
    // FORMAT DATE
    // =========================
    const formatDate = (date) => {
        if (!date) return "Chưa cập nhật";

        return new Date(date).toLocaleDateString("vi-VN");
    };

    const openCreateForm = () => {
        setEditingNewsId(null);
        setForm({
            title: "",
            slug: "",
            summary: "",
            content: "",
            thumbnailUrl: "",
            category: "Tin tức",
            isPublished: false
        });
        setShowAddModal(true);
    };

    return (
        <>
            {isAdmin ? (
                <main className="container-fluid py-4">
                    <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-4">
                        <div>
                            <span className="small fw-bold text-uppercase text-primary">Quản trị nội dung</span>
                            <h1 className="h3 fw-bold mb-1">Quản lý tin tức</h1>
                            <p className="text-secondary mb-0">Tạo, cập nhật và quản lý trạng thái tin tức bệnh viện.</p>
                        </div>
                        <button type="button" className="btn btn-primary" onClick={openCreateForm}>
                            <i className="bi bi-plus-lg me-2" />
                            Thêm tin tức
                        </button>
                    </div>

                    <section className="card border-0 shadow-sm mb-4">
                        <div className="card-body">
                            <div className="row g-3">
                                <div className="col-md-8">
                                    <label className="form-label" htmlFor="adminNewsSearch">Tìm tin tức</label>
                                    <input
                                        id="adminNewsSearch"
                                        type="search"
                                        className="form-control"
                                        placeholder="Tìm theo tiêu đề, tóm tắt hoặc nội dung..."
                                        value={search}
                                        onChange={(event) => {
                                            setSearch(event.target.value);
                                            setCurrentPage(1);
                                        }}
                                    />
                                </div>
                                <div className="col-md-4">
                                    <label className="form-label" htmlFor="adminNewsCategory">Danh mục</label>
                                    <AppSelect
                                        id="adminNewsCategory"
                                        value={category}
                                        onChange={(event) => {
                                            setCategory(event.target.value);
                                            setCurrentPage(1);
                                        }}
                                    >
                                        {categories.map((item) => (
                                            <option key={item || "all"} value={item}>
                                                {item || "Tất cả danh mục"}
                                            </option>
                                        ))}
                                    </AppSelect>
                                </div>
                            </div>
                        </div>
                    </section>

                    {error && (
                        <div className="alert alert-danger d-flex justify-content-between align-items-center">
                            <span>{error}</span>
                            <button type="button" className="btn btn-sm btn-outline-danger" onClick={loadNews}>
                                Thử lại
                            </button>
                        </div>
                    )}

                    {loading ? (
                        <div className="text-center py-5">
                            <div className="spinner-border text-primary" role="status" />
                        </div>
                    ) : (
                        <>
                            <ContentAdminTable
                                items={pageNews}
                                totalItems={filteredNews.length}
                                title="Danh sách tin tức"
                                icon="bi-newspaper"
                                onView={(item) => handleViewNews(item.newsId)}
                                onEdit={editNews}
                                onDelete={(item) => deleteNews(item.newsId)}
                            />
                            <Pagination
                                totalItems={filteredNews.length}
                                page={displayPage}
                                pageSize={pageSize}
                                onPageChange={setCurrentPage}
                                onPageSizeChange={setPageSize}
                                pageSizeOptions={[6, 12, 24]}
                                label="tin tức"
                            />
                        </>
                    )}
                </main>
            ) : (
                <>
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

                    {isAdmin && (
                        <button
                            className="btn btn-med rounded-pill px-4"
                            onClick={openCreateForm}
                        >
                            <i className="bi bi-plus-lg me-1"></i>
                            Thêm tin tức
                        </button>
                    )}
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
                                onChange={(e) => {
                                    setSearch(e.target.value)
                                    setCurrentPage(1);
                                }}
                            />
                        </div>

                        <div className="col-md-3">
                            <AppSelect
                                value={category}
                                onChange={(e) => {
                                    setCategory(e.target.value)
                                    setCurrentPage(1);
                                }}
                            >
                                {categories.map((item) => (
                                    <option
                                        key={item || "all"}
                                        value={item}
                                    >
                                        {item || "Tất cả"}
                                    </option>
                                ))}
                            </AppSelect>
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
                            {pageNews.map((item) => (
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
                                            {isAdmin && !item.isPublished && (
                                                <span className="badge text-bg-secondary mt-2">
                                                    Bản nháp
                                                </span>
                                            )}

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
                                            {isAdmin && (
                                                <div className="d-flex gap-2 mt-3">
                                                    <button
                                                        className="btn btn-outline-primary btn-sm"
                                                        onClick={() => editNews(item)}
                                                    >
                                                        Sửa
                                                    </button>
                                                    <button
                                                        className="btn btn-outline-danger btn-sm"
                                                        onClick={() => deleteNews(item.newsId)}
                                                    >
                                                        Xóa
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    </article>
                                </div>
                            ))}
                        </div>
                    )}
                {!loading && filteredNews.length > 0 && (
                    <Pagination
                        totalItems={filteredNews.length}
                        page={displayPage}
                        pageSize={pageSize}
                        onPageChange={setCurrentPage}
                        onPageSizeChange={setPageSize}
                        pageSizeOptions={[6, 12, 24]}
                        label="tin tức"
                    />
                )}
            </main>
                </>
            )}

            {/* ================= ADD MODAL ================= */}
            {showAddModal && (
                <div className="custom-modal admin-content-form">
                    <div
                        className="modal-backdrop-custom"
                        onClick={() =>
                            setShowAddModal(false)
                        }
                    ></div>

                    <div className="custom-modal-dialog modal-lg admin-content-form__dialog">
                        <form
                            className="custom-modal-content admin-content-form__panel"
                            onSubmit={handleSubmit}
                        >
                            <div className="modal-header">
                                <h5 className="modal-title">
                                    {editingNewsId ? "Sửa tin tức" : "Thêm tin tức"}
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

                                    <div className="col-md-4">
                                        <label className="form-label">
                                            Danh mục
                                        </label>
                                        <AppSelect
                                            name="category"
                                            value={form.category}
                                            onChange={handleChange}
                                        >
                                            {categories.filter(Boolean).map((item) => (
                                                <option key={item} value={item}>{item}</option>
                                            ))}
                                        </AppSelect>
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
                                    <div className="col-12">
                                        <div className="form-check">
                                            <input
                                                type="checkbox"
                                                className="form-check-input"
                                                id="newsPublished"
                                                name="isPublished"
                                                checked={form.isPublished}
                                                onChange={handleChange}
                                            />
                                            <label className="form-check-label" htmlFor="newsPublished">
                                                Công khai tin tức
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
        </>
    );
}

export default News;

