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
    indexOffset = 0,
    onEdit,
    onApprove,
    onReject,
    onCancel,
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
                            <th>Thời lượng/lượt</th>
                            <th>Ca</th>
                            <th>Số bệnh nhân</th>
                            <th>Trạng thái</th>
                            <th>Lý do từ chối</th>
                            <th className="text-end px-4">
                                Thao tác
                            </th>
                        </tr>
                    </thead>

                    <tbody>

                        {schedules.length === 0 ? (
                            <tr>
                                <td
                                    colSpan="10"
                                    className="text-center py-5 text-muted"
                                >
                                    Chưa có lịch làm việc
                                </td>
                            </tr>
                        ) : (
                            schedules.map((schedule, index) => (
                                <tr key={schedule.scheduleId}>

                                    <td className="px-4">
                                        {indexOffset + index + 1}
                                    </td>

                                    <td>
                                        <div className="fw-semibold">{schedule.doctorName || `Bác sĩ #${schedule.doctorId}`}</div>
                                        <small className="text-muted">{schedule.doctorCode}</small>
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

                                    <td>{schedule.durationMinutes} phút</td>

                                    <td>
                                        {schedule.session ||
                                            "Không xác định"}
                                    </td>

                                    <td>
                                        {schedule.maxPatients}
                                    </td>

                                    <td>
                                        <span className={`badge ${schedule.status === "Approved" ? "bg-success-subtle text-success" : schedule.status === "Pending" ? "bg-warning-subtle text-warning-emphasis" : schedule.status === "Rejected" ? "bg-danger-subtle text-danger" : "bg-secondary-subtle text-secondary"}`}>
                                            {schedule.status === "Approved" ? "Đã duyệt" : schedule.status === "Pending" ? "Chờ duyệt" : schedule.status === "Rejected" ? "Từ chối" : "Đã hủy"}
                                        </span>
                                    </td>

                                    <td>
                                        {schedule.rejectionReason || "—"}
                                    </td>

                                    <td className="text-end px-4">

                                        <div className="btn-group">

                                            {schedule.status === "Pending" && (
                                                <>
                                                    <button className="btn btn-sm btn-outline-success" onClick={() => onApprove(schedule.scheduleId)}>Duyệt</button>
                                                    <button className="btn btn-sm btn-outline-danger" onClick={() => onReject(schedule)}>Từ chối</button>
                                                </>
                                            )}
                                            <button className="btn btn-sm btn-outline-warning" onClick={() => onEdit(schedule)}>Sửa</button>
                                            {schedule.status !== "Cancelled" && (
                                                <button className="btn btn-sm btn-outline-secondary" onClick={() => onCancel(schedule.scheduleId)}>Hủy lịch</button>
                                            )}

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