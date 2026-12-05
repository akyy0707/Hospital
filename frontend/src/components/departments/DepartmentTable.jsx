function DepartmentTable({
    departments,
    indexOffset = 0,
    onEdit,
    onDelete,
    onView,
}) {
    return (
        <div className="card border-0 shadow-sm">
            <div className="card-body p-0">
                <div className="table-responsive">
                    <table className="table table-hover align-middle mb-0">
                        <thead className="table-light">
                            <tr>
                                <th className="px-4">#</th>
                                <th>Khoa</th>
                                <th>Mô tả</th>
                                <th>Số bác sĩ</th>
                                <th>Trạng thái</th>
                                <th className="text-end px-4">Thao tác</th>
                            </tr>
                        </thead>

                        <tbody>
                            {departments.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan="6"
                                        className="text-center py-5 text-muted"
                                    >
                                        Chưa có khoa nào
                                    </td>
                                </tr>
                            ) : (
                                departments.map((department, index) => (
                                    <tr key={department.departmentId}>
                                        <td className="px-4">
                                            {indexOffset + index + 1}
                                        </td>

                                        <td>
                                            <div className="fw-semibold">
                                                {department.departmentName}
                                            </div>
                                        </td>

                                        <td>
                                            <span className="text-muted">
                                                {department.description || "Chưa có mô tả"}
                                            </span>
                                        </td>

                                        <td>
                                            <span className="badge bg-primary-subtle text-primary">
                                                {department.doctorCount ?? 0} bác sĩ
                                            </span>
                                        </td>

                                        <td>
                                            {department.isActive ? (
                                                <span className="badge bg-success-subtle text-success">
                                                    Đang hoạt động
                                                </span>
                                            ) : (
                                                <span className="badge bg-secondary-subtle text-secondary">
                                                    Ngừng hoạt động
                                                </span>
                                            )}
                                        </td>

                                        <td className="text-end px-4">
                                            <div className="btn-group">
                                                <button
                                                    className="btn btn-sm btn-outline-primary"
                                                    onClick={() =>
                                                        onView(department.departmentId)
                                                    }
                                                >
                                                    Xem
                                                </button>

                                                <button
                                                    className="btn btn-sm btn-outline-warning"
                                                    onClick={() =>
                                                        onEdit(department)
                                                    }
                                                >
                                                    Sửa
                                                </button>

                                                <button
                                                    className="btn btn-sm btn-outline-danger"
                                                    onClick={() =>
                                                        onDelete(department.departmentId)
                                                    }
                                                >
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
            </div>
        </div>
    );
}

export default DepartmentTable;