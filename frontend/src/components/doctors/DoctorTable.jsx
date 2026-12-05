function DoctorTable({
    doctors,
    indexOffset = 0,
    onEdit,
    onDelete,
    onView,
}) {
    return (
        <div className="card border-0 shadow-sm">
            <div className="table-responsive">

                <table className="table table-hover align-middle mb-0">

                    <thead className="table-light">
                        <tr>
                            <th className="px-4">#</th>
                            <th>Mã BS</th>
                            <th>Bác sĩ</th>
                            <th>Chuyên khoa</th>
                            <th>Khoa</th>
                            <th>Kinh nghiệm</th>
                            <th>Phí khám</th>
                            <th>Trạng thái</th>
                            <th className="text-end px-4">
                                Thao tác
                            </th>
                        </tr>
                    </thead>

                    <tbody>

                        {doctors.length === 0 ? (
                            <tr>
                                <td
                                    colSpan="9"
                                    className="text-center py-5 text-muted"
                                >
                                    Chưa có bác sĩ
                                </td>
                            </tr>
                        ) : (
                            doctors.map((doctor, index) => (
                                <tr key={doctor.doctorId}>

                                    <td className="px-4">
                                        {indexOffset + index + 1}
                                    </td>

                                    <td>
                                        <span className="fw-semibold">
                                            {doctor.doctorCode}
                                        </span>
                                    </td>

                                    <td>
                                        <div className="fw-semibold">
                                            User #{doctor.userId}
                                        </div>

                                        <small className="text-muted">
                                            {doctor.position || "Bác sĩ"}
                                        </small>
                                    </td>

                                    <td>
                                        {doctor.specialization ||
                                            "Chưa cập nhật"}
                                    </td>

                                    <td>
                                        {doctor.departmentName ||
                                            `Khoa #${doctor.departmentId}`}
                                    </td>

                                    <td>
                                        {doctor.experienceYears ?? 0} năm
                                    </td>

                                    <td>
                                        {doctor.consultationFee
                                            ? Number(
                                                doctor.consultationFee
                                            ).toLocaleString("vi-VN") + " đ"
                                            : "Chưa cập nhật"}
                                    </td>

                                    <td>
                                        {doctor.isActive ? (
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
                                                    onView(doctor.doctorId)
                                                }
                                            >
                                                Xem
                                            </button>

                                            <button
                                                className="btn btn-sm btn-outline-warning"
                                                onClick={() =>
                                                    onEdit(doctor)
                                                }
                                            >
                                                Sửa
                                            </button>

                                            <button
                                                className="btn btn-sm btn-outline-danger"
                                                onClick={() =>
                                                    onDelete(doctor.doctorId)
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
    );
}

export default DoctorTable;