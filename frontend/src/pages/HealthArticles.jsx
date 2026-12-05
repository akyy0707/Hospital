
import { useEffect, useMemo, useState } from "react";
import contentService from "../services/contentService";
import "./HealthArticles.css";
import AppSelect from "../components/AppSelect";
import ContentAdminTable from "../components/content/ContentAdminTable";
import Pagination from "../components/Pagination";
import { PERMISSIONS, hasPermission } from "../utils/permissions";

const PAGE_SIZE = 6;

const categories = ["", "Tim mạch", "Dinh dưỡng", "Hô hấp", "Tiêu hóa"];

function HealthArticles() {
    // Người có quyền đăng bài thấy bản nháp và nút thêm/sửa/xóa.
    const [isAdmin] = useState(() => hasPermission(PERMISSIONS.CONTENT_MANAGE));
    const [articles, setArticles] = useState([]);
    const [search, setSearch] = useState("");
    const [category, setCategory] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(PAGE_SIZE);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [showAddModal, setShowAddModal] = useState(false);
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [selectedArticle, setSelectedArticle] = useState(null);
    const [editingArticleId, setEditingArticleId] = useState(null);

    const [form, setForm] = useState({
        title: "",
        category: "Tim mạch",
        slug: "",
        summary: "",
        content: "",
        thumbnailUrl: "",
        isPublished: false
    });

    // =========================
    // GET DANH SÁCH BÀI VIẾT
    // =========================
    const loadArticles = async () => {
        try {
            setLoading(true);
            setError("");

            const data = await contentService.getHealthArticles(isAdmin);
            setArticles(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error(err);
            setError(err.message || "Có lỗi xảy ra khi tải dữ liệu.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        let isCurrent = true;
        contentService.getHealthArticles(isAdmin)
            .then((data) => {
                if (isCurrent) setArticles(Array.isArray(data) ? data : []);
            })
            .catch((err) => {
                if (isCurrent) setError(err.message || "Có lỗi xảy ra khi tải dữ liệu.");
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
    const totalPages = Math.max(1, Math.ceil(filteredArticles.length / pageSize));
    const displayPage = Math.min(currentPage, Math.max(totalPages, 1));
    const pageArticles = filteredArticles.slice(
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
    // POST THÊM BÀI VIẾT
    // =========================
    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            await contentService.saveHealthArticle(editingArticleId, {
                ...form,
                title: form.title.trim(),
                slug: form.slug.trim(),
                summary: form.summary.trim() || null,
                content: form.content.trim(),
                thumbnailUrl: form.thumbnailUrl.trim() || null,
                category: form.category || null
            });

            setShowAddModal(false);
            setEditingArticleId(null);

            setForm({
                title: "",
                category: "Tim mạch",
                slug: "",
                summary: "",
                content: "",
                thumbnailUrl: "",
                isPublished: false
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
            const data = await contentService.getHealthArticleById(id);

            setSelectedArticle(data);
            setShowDetailModal(true);
        } catch (err) {
            console.error(err);
            alert("Không thể tải bài viết.");
        }
    };

    const editArticle = (article) => {
        setEditingArticleId(article.articleId);
        setForm({
            title: article.title || "",
            category: article.category || "Tim mạch",
            slug: article.slug || "",
            summary: article.summary || "",
            content: article.content || "",
            thumbnailUrl: article.thumbnailUrl || "",
            isPublished: Boolean(article.isPublished)
        });
        setShowAddModal(true);
    };

    const deleteArticle = async (id) => {
        if (!window.confirm("Bạn có chắc muốn xóa bài viết này?")) return;
        try {
            await contentService.deleteHealthArticle(id);
            await loadArticles();
        } catch (err) {
            setError(err.message || "Không thể xóa bài viết.");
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
        setEditingArticleId(null);
        setForm({
            title: "",
            category: "Tim mạch",
            slug: "",
            summary: "",
            content: "",
            thumbnailUrl: "",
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
                            <h1 className="h3 fw-bold mb-1">Quản lý bài viết sức khỏe</h1>
                            <p className="text-secondary mb-0">Tạo, cập nhật và quản lý trạng thái bài viết sức khỏe.</p>
                        </div>
                        <button type="button" className="btn btn-primary" onClick={openCreateForm}>
                            <i className="bi bi-plus-lg me-2" />
                            Thêm bài viết
                        </button>
                    </div>

                    <section className="card border-0 shadow-sm mb-4">
                        <div className="card-body">
                            <div className="row g-3">
                                <div className="col-md-8">
                                    <label className="form-label" htmlFor="adminArticleSearch">Tìm bài viết</label>
                                    <input
                                        id="adminArticleSearch"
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
                                    <label className="form-label" htmlFor="adminArticleCategory">Danh mục</label>
                                    <AppSelect
                                        id="adminArticleCategory"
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
                            <button type="button" className="btn btn-sm btn-outline-danger" onClick={loadArticles}>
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
                                items={pageArticles}
                                totalItems={filteredArticles.length}
                                title="Danh sách bài viết sức khỏe"
                                icon="bi-heart-pulse"
                                onView={(article) => handleViewArticle(article.articleId)}
                                onEdit={editArticle}
                                onDelete={(article) => deleteArticle(article.articleId)}
                            />
                            <Pagination
                                totalItems={filteredArticles.length}
                                page={displayPage}
                                pageSize={pageSize}
                                onPageChange={setCurrentPage}
                                onPageSizeChange={setPageSize}
                                pageSizeOptions={[6, 12, 24]}
                                label="bài viết sức khỏe"
                            />
                        </>
                    )}
                </main>
            ) : (
                <>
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
                                        onChange={(e) => {
                                            setSearch(e.target.value)
                                            setCurrentPage(1);
                                        }}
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

                    {isAdmin && (
                        <button
                            className="btn btn-med rounded-pill px-4"
                            onClick={openCreateForm}
                        >
                            <i className="bi bi-plus-lg me-1"></i>
                            Thêm bài viết
                        </button>
                    )}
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
                            onClick={() => {
                                setCategory(item);
                                setCurrentPage(1);
                            }}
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
                        {pageArticles.map((article) => (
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
                                        {isAdmin && !article.isPublished && (
                                            <span className="badge text-bg-secondary mt-2">
                                                Bản nháp
                                            </span>
                                        )}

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
                                        {isAdmin && (
                                            <div className="d-flex gap-2 mt-3">
                                                <button
                                                    className="btn btn-outline-primary btn-sm"
                                                    onClick={() => editArticle(article)}
                                                >
                                                    Sửa
                                                </button>
                                                <button
                                                    className="btn btn-outline-danger btn-sm"
                                                    onClick={() => deleteArticle(article.articleId)}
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
                {!loading && filteredArticles.length > 0 && (
                    <Pagination
                        totalItems={filteredArticles.length}
                        page={displayPage}
                        pageSize={pageSize}
                        onPageChange={setCurrentPage}
                        onPageSizeChange={setPageSize}
                        pageSizeOptions={[6, 12, 24]}
                        label="bài viết sức khỏe"
                    />
                )}
            </main>
                </>
            )}

            {/* ADD MODAL */}
            {showAddModal && (
                <div className="custom-modal admin-content-form">
                    <div
                        className="modal-backdrop-custom"
                        onClick={() => setShowAddModal(false)}
                    ></div>

                    <div className="custom-modal-dialog modal-lg admin-content-form__dialog">
                        <form
                            className="custom-modal-content admin-content-form__panel"
                            onSubmit={handleSubmit}
                        >
                            <div className="modal-header">
                                <h5 className="modal-title">
                                    {editingArticleId ? "Sửa bài viết sức khỏe" : "Thêm bài viết sức khỏe"}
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

                                        <AppSelect
                                            name="category"
                                            value={form.category}
                                            onChange={handleChange}
                                        >
                                            <option>Tim mạch</option>
                                            <option>Dinh dưỡng</option>
                                            <option>Hô hấp</option>
                                            <option>Tiêu hóa</option>
                                        </AppSelect>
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

                                    <div className="col-12">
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
        </>
    );
}

export default HealthArticles;
