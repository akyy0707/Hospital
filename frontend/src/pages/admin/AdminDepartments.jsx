import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";

import DepartmentForm from "../../components/departments/DepartmentForm";
import DepartmentTable from "../../components/departments/DepartmentTable";
import Pagination from "../../components/Pagination";
import departmentService from "../../services/departmentService";

const PAGE_SIZE = 10;

function AdminDepartments() {
    const navigate = useNavigate();
    const [departments, setDepartments] = useState([]);
    const [editingDepartment, setEditingDepartment] = useState(null);
    const [loading, setLoading] = useState(true);
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(PAGE_SIZE);
    const [error, setError] = useState("");

    const loadDepartments = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const data = await departmentService.getAll();
            setDepartments(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error(err);
            setError("Không thể tải danh sách chuyên khoa.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const run = async () => {
            await loadDepartments();
        };
        run();
    }, [loadDepartments]);


    const totalPages = Math.max(1, Math.ceil(departments.length / pageSize));
    const displayPage = Math.min(currentPage, Math.max(totalPages, 1));
    const pageDepartments = departments.slice(
        (displayPage - 1) * pageSize,
        displayPage * pageSize
    );

    const handleSubmit = async (data) => {
        try {
            if (editingDepartment) {
                await departmentService.update(
                    editingDepartment.departmentId,
                    data
                );
            } else {
                await departmentService.create(data);
            }

            setEditingDepartment(null);
            await loadDepartments();
        } catch (err) {
            console.error(err);
            alert(
                err.response?.data ||
                "Có lỗi xảy ra khi lưu thông tin."
            );
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Bạn có chắc muốn xóa chuyên khoa này?")) {
            return;
        }

        try {
            await departmentService.delete(id);
            await loadDepartments();
        } catch (err) {
            alert(
                err.response?.data ||
                "Không thể xóa chuyên khoa."
            );
        }
    };

    return (
        <>
            <div className="mb-4">
                <h2 className="fw-bold mb-1 fs-3">
                    Quản lý chuyên khoa
                </h2>
                <p className="text-muted mb-0">
                    Thêm, cập nhật và quản lý trạng thái chuyên khoa.
                </p>
            </div>

            {error && (
                <div className="alert alert-danger">
                    {error}
                    <button
                        type="button"
                        className="btn btn-sm btn-outline-danger ms-3"
                        onClick={loadDepartments}
                    >
                        Thử lại
                    </button>
                </div>
            )}

            <DepartmentForm
                department={editingDepartment}
                onSubmit={handleSubmit}
                onCancel={() => setEditingDepartment(null)}
            />

            {loading ? (
                <div className="text-center py-5">
                    <div className="spinner-border text-primary" role="status" />
                </div>
            ) : (
                <>
                    <DepartmentTable
                        departments={pageDepartments}
                        indexOffset={(displayPage - 1) * pageSize}
                        onEdit={setEditingDepartment}
                        onDelete={handleDelete}
                        onView={(id) => navigate(`/admin/departments/${id}`)}
                    />
                    <Pagination
                        totalItems={departments.length}
                        page={displayPage}
                        pageSize={pageSize}
                        onPageChange={setCurrentPage}
                        onPageSizeChange={setPageSize}
                        label="chuyên khoa"
                    />
                </>
            )}
        </>
    );
}

export default AdminDepartments;