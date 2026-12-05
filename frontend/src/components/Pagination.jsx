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
            </div>
        </nav>
    );
}
