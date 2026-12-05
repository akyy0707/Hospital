import { useCallback, useEffect, useState } from "react";
import payrollService from "../../../services/payrollService";
import { getApiErrorMessage } from "../../../services/api";
import { formatMoney } from "../../../utils/format";
import Pagination from "../../../components/Pagination";

/** Hồ sơ lương: lương cơ bản và phụ cấp cố định của từng nhân viên (kể cả bác sĩ). */
export default function SalaryProfilesTab() {
  const [rows, setRows] = useState([]);
  const [edits, setEdits] = useState({});
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState(null);

  const load = useCallback(async () => {
    const data = await payrollService.getSalaries();
    setRows(Array.isArray(data) ? data : []);
  }, []);

  useEffect(() => {
    const run = async () => {
      try {
        await load();
      } catch (error) {
        setNotice({ type: "danger", message: getApiErrorMessage(error, "Không tải được hồ sơ lương.") });
      } finally {
        setLoading(false);
      }
    };
    run();
  }, [load]);

  const valueOf = (row, field) => edits[row.userId]?.[field] ?? row[field];
  const change = (row, field, value) =>
    setEdits((current) => ({ ...current, [row.userId]: { ...current[row.userId], [field]: value } }));
  const isDirty = (row) => edits[row.userId] !== undefined;

  const save = async (row) => {
    setBusyId(row.userId);
    setNotice(null);
    try {
      await payrollService.saveSalary(row.userId, {
        baseSalary: Number(valueOf(row, "baseSalary")) || 0,
        allowance: Number(valueOf(row, "allowance")) || 0,
      });
      setEdits((current) => {
        const next = { ...current };
        delete next[row.userId];
        return next;
      });
      await load();
      setNotice({ type: "success", message: `Đã lưu lương của ${row.fullName}.` });
    } catch (error) {
      setNotice({ type: "danger", message: getApiErrorMessage(error, "Không lưu được hồ sơ lương.") });
    } finally {
      setBusyId(null);
    }
  };

  const keyword = search.trim().toLowerCase();
  const roleOptions = [...new Set(rows.flatMap((row) => row.roles || []))].sort();
  const visible = rows.filter((row) =>
    (!keyword || row.fullName.toLowerCase().includes(keyword) || row.username.toLowerCase().includes(keyword)) &&
    (roleFilter === "All" || (row.roles || []).includes(roleFilter)) &&
    (statusFilter === "All" || (statusFilter === "Active" ? row.isActive : !row.isActive)));
  const totalPages = Math.max(1, Math.ceil(visible.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageRows = visible.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const missing = rows.filter((row) => !row.hasProfile && row.isActive).length;

  return (
    <section className="card border-0 shadow-sm">
      <div className="card-body">
        <div className="d-flex flex-wrap justify-content-between gap-2 mb-3">
          <div>
            <h2 className="h5 fw-bold mb-1">Hồ sơ lương</h2>
            <p className="text-secondary small mb-0">
              Lương cơ bản tính cho đủ ngày công chuẩn của tháng; phụ cấp cộng nguyên mỗi tháng.
              {missing > 0 && <> Còn <strong>{missing}</strong> nhân viên chưa khai báo lương.</>}
            </p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <input className="form-control w-auto" placeholder="Tìm nhân viên" aria-label="Tìm nhân viên"
              value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
            <select className="form-select w-auto" aria-label="Lọc hồ sơ lương theo vai trò"
              value={roleFilter} onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }}>
              <option value="All">Tất cả vai trò</option>
              {roleOptions.map((role) => <option key={role} value={role}>{role}</option>)}
            </select>
            <select className="form-select w-auto" aria-label="Lọc hồ sơ lương theo trạng thái"
              value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
              <option value="All">Tất cả trạng thái</option>
              <option value="Active">Đang hoạt động</option>
              <option value="Inactive">Đã khóa</option>
            </select>
          </div>
        </div>
        {notice && <div className={`alert alert-${notice.type}`}>{notice.message}</div>}
        {loading ? (
          <div className="text-center py-5"><div className="spinner-border text-primary" role="status" /></div>
        ) : (
          <div className="table-responsive">
            <table className="table align-middle mb-0">
              <thead className="table-light">
                <tr><th>Nhân viên</th><th>Vai trò</th><th style={{ width: 180 }}>Lương cơ bản</th><th style={{ width: 160 }}>Phụ cấp</th><th /></tr>
              </thead>
              <tbody>
                {visible.length === 0 ? (
                  <tr><td colSpan="5" className="text-center text-secondary py-4">Không có nhân viên.</td></tr>
                ) : pageRows.map((row) => (
                  <tr key={row.userId} className={row.isActive ? "" : "text-secondary"}>
                    <td>
                      <strong>{row.fullName}</strong>
                      <div className="small text-secondary">{row.username}{!row.isActive && " · đã khóa"}</div>
                    </td>
                    <td className="small">{row.roles.join(", ")}</td>
                    <td>
                      <input type="number" min="0" step="100000" className="form-control form-control-sm"
                        aria-label={`Lương cơ bản của ${row.fullName}`}
                        value={valueOf(row, "baseSalary")} onChange={(e) => change(row, "baseSalary", e.target.value)} />
                      {!isDirty(row) && <div className="small text-secondary">{formatMoney(row.baseSalary)}</div>}
                    </td>
                    <td>
                      <input type="number" min="0" step="50000" className="form-control form-control-sm"
                        aria-label={`Phụ cấp của ${row.fullName}`}
                        value={valueOf(row, "allowance")} onChange={(e) => change(row, "allowance", e.target.value)} />
                    </td>
                    <td className="text-end">
                      <button type="button" className="btn btn-sm btn-primary"
                        disabled={!isDirty(row) || busyId === row.userId} onClick={() => save(row)}>
                        Lưu
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!loading && (
          <Pagination
            totalItems={visible.length}
            page={currentPage}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            label="hồ sơ lương"
          />
        )}
      </div>
    </section>
  );
}
