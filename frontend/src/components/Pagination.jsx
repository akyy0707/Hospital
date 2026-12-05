<<<<<<< HEAD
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
=======
import { useId } from "react";

const DEFAULT_PAGE_SIZES = [10, 25, 50];

export default function Pagination({
    totalItems,
    page,
    pageSize,
    onPageChange,
    onPageSizeChange,
    label,
    pageSizeOptions = DEFAULT_PAGE_SIZES,
}) {
    const selectId = useId();
    if (totalItems === 0) return null;

    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
    const currentPage = Math.min(Math.max(1, page), totalPages);
    const firstItem = (currentPage - 1) * pageSize + 1;
    const lastItem = Math.min(currentPage * pageSize, totalItems);

    return (
        <nav className="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-3" aria-label={`Phân trang ${label}`}>
            <div className="d-flex align-items-center gap-2 small">
                <label htmlFor={selectId} className="text-secondary">Dòng/trang</label>
                <select
                    id={selectId}
                    className="form-select form-select-sm w-auto"
                    value={pageSize}
                    onChange={(event) => {
                        onPageSizeChange(Number(event.target.value));
                        onPageChange(1);
                    }}
                >
                    {pageSizeOptions.map((size) => <option key={size} value={size}>{size}</option>)}
                </select>
                <span className="text-secondary">{firstItem}–{lastItem} / {totalItems}</span>
            </div>
            <div className="d-flex align-items-center gap-2">
                <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary"
                    disabled={currentPage === 1}
                    onClick={() => onPageChange(currentPage - 1)}
                >
                    Trước
                </button>
                <span className="small text-secondary" aria-live="polite">Trang {currentPage}/{totalPages}</span>
                <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary"
                    disabled={currentPage === totalPages}
                    onClick={() => onPageChange(currentPage + 1)}
                >
                    Sau
                </button>
>>>>>>> 1d7d84e2b3fe1261683c47a34ca359186bf80873
            </div>
        </nav>
    );
}
