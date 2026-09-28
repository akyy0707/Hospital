const dayNames = [
    "Chủ nhật",
    "Thứ 2",
    "Thứ 3",
    "Thứ 4",
    "Thứ 5",
    "Thứ 6",
    "Thứ 7",
];

function ScheduleTable({
    schedules,
    onEdit,
    onDelete,
}) {
    return (
        <div className="card border-0 shadow-sm">

            <div className="table-responsive">

                <table className="table table-hover align-middle mb-0">

                    <thead className="table-light">
                        <tr>
                            <th className="px-4">#</th>
                            <th>Bác sĩ</th>
                            <th>Ngày</th>
                            <th>Thời gian</th>
                            <th>Ca</th>
                            <th>Số bệnh nhân</th>
                            <th>Trạng thái</th>
                            <th className="text-end px-4">
                                Thao tác
                            </th>
                        </tr>
                    </thead>

                    <tbody>

                        {schedules.length === 0 ? (
                            <tr>
                                <td
                                    colSpan="8"
                                    className="text-center py-5 text-muted"
                                >
                                    Chưa có lịch làm việc
                                </td>
                            </tr>
                        ) : (
                            schedules.map((schedule, index) => (
                                <tr key={schedule.scheduleId}>

                                    <td className="px-4">
                                        {index + 1}
                                    </td>

                                    <td>
                                        Bác sĩ #{schedule.doctorId}
                                    </td>

                                    <td>
                                        <span className="fw-semibold">
                                            {dayNames[schedule.dayOfWeek]}
                                        </span>
                                    </td>

                                    <td>
                                        {schedule.startTime} -{" "}
                                        {schedule.endTime}
                                    </td>

                                    <td>
                                        {schedule.session ||
                                            "Không xác định"}
                                    </td>

                                    <td>
                                        {schedule.maxPatients}
                                    </td>

                                    <td>
                                        {schedule.isActive ? (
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
                                                className="btn btn-sm btn-outline-warning"
                                                onClick={() =>
                                                    onEdit(schedule)
                                                }
                                            >
                                                Sửa
                                            </button>

                                            <button
                                                className="btn btn-sm btn-outline-danger"
                                                onClick={() =>
                                                    onDelete(
                                                        schedule.scheduleId
                                                    )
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

export default ScheduleTable;