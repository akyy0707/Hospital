export default function Pagination({
    currentPage,
    pageSize,
    totalItems,
    onPageChange,
    ariaLabel,
    itemLabel,
}) {
    if (totalItems === 0) return null;

    const totalPages = Math.ceil(totalItems / pageSize);
    const displayPage = Math.min(currentPage, totalPages);
    const firstItem = (displayPage - 1) * pageSize + 1;
    const lastItem = Math.min(displayPage * pageSize, totalItems);

    return (
        <nav className="mt-4" aria-label={ariaLabel}>
            <div className="d-flex flex-column flex-sm-row justify-content-between align-items-center gap-2">
                <p className="small text-secondary mb-0">
                    Hiển thị {firstItem}–{lastItem} trên {totalItems} {itemLabel}
                </p>
                <ul className="pagination pagination-sm mb-0">
                    <li className={`page-item ${displayPage === 1 ? "disabled" : ""}`}>
                        <button
                            type="button"
                            className="page-link"
                            onClick={() => onPageChange(displayPage - 1)}
                            disabled={displayPage === 1}
                        >
                            Trước
                        </button>
                    </li>
                    <li className="page-item disabled" aria-current="page">
                        <span className="page-link">
                            Trang {displayPage} / {totalPages}
                        </span>
                    </li>
                    <li className={`page-item ${displayPage === totalPages ? "disabled" : ""}`}>
                        <button
                            type="button"
                            className="page-link"
                            onClick={() => onPageChange(displayPage + 1)}
                            disabled={displayPage === totalPages}
                        >
                            Sau
                        </button>
                    </li>
                </ul>
            </div>
        </nav>
    );
}
