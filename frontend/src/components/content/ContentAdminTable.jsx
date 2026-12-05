import "../../styles/admin/content-management.css";

function formatDate(value) {
    if (!value) return "—";
    return new Date(value).toLocaleDateString("vi-VN");
}

export default function ContentAdminTable({
    items,
    totalItems,
    title,
    onView,
    onEdit,
    onDelete,
    icon,
}) {
    return (
        <section className="card border-0 shadow-sm">
            <div className="card-header bg-white py-3 d-flex align-items-center justify-content-between gap-3">
                <h2 className="h5 fw-bold mb-0">{title}</h2>
                <span className="badge rounded-pill text-bg-light">
                    {totalItems} mục
                </span>
            </div>
            <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                    <thead className="table-light">
                        <tr>
                            <th className="ps-3">Nội dung</th>
                            <th>Danh mục</th>
                            <th>Ngày đăng</th>
                            <th>Trạng thái</th>
                            <th className="text-end pe-3">Thao tác</th>
                        </tr>
                    </thead>
                    <tbody>
                        {items.length === 0 ? (
                            <tr>
                                <td colSpan="5" className="text-center text-secondary py-5">
                                    Không tìm thấy nội dung phù hợp.
                                </td>
                            </tr>
                        ) : (
                            items.map((item) => (
                                <tr key={item.newsId ?? item.articleId}>
                                    <td className="ps-3">
                                        <div className="content-admin-preview">
                                            {item.thumbnailUrl ? (
                                                <img
                                                    className="content-admin-thumbnail"
                                                    src={item.thumbnailUrl}
                                                    alt=""
                                                />
                                            ) : (
                                                <span className="content-admin-thumbnail content-admin-thumbnail--empty" aria-hidden="true">
                                                    <i className={`bi ${icon}`} />
                                                </span>
                                            )}
                                            <span className="content-admin-copy">
                                                <strong>{item.title}</strong>
                                                <small>{item.summary || "Chưa có nội dung tóm tắt."}</small>
                                            </span>
                                        </div>
                                    </td>
                                    <td>{item.category || "Chưa phân loại"}</td>
                                    <td>{formatDate(item.publishedAt || item.createdAt)}</td>
                                    <td>
                                        <span className={`badge ${item.isPublished ? "bg-success-subtle text-success" : "bg-secondary-subtle text-secondary"}`}>
                                            {item.isPublished ? "Đã công khai" : "Bản nháp"}
                                        </span>
                                    </td>
                                    <td className="text-end pe-3">
                                        <div className="btn-group btn-group-sm">
                                            <button type="button" className="btn btn-outline-primary" onClick={() => onView(item)}>
                                                Xem
                                            </button>
                                            <button type="button" className="btn btn-outline-warning" onClick={() => onEdit(item)}>
                                                Sửa
                                            </button>
                                            <button type="button" className="btn btn-outline-danger" onClick={() => onDelete(item)}>
                                                Xóa
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </section>
    );
}
