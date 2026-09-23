import { useNavigate } from "react-router-dom";

function AppointmentCard({ appointment }) {
    const navigate = useNavigate();

    const getStatusClass = (status) => {
        switch (status) {
            case "Pending":
                return "status-pending";

            case "Confirmed":
                return "status-confirmed";

            case "Completed":
                return "status-completed";

            case "Cancelled":
                return "status-cancelled";

            case "NoShow":
                return "status-noshow";

            default:
                return "";
        }
    };

    const getStatusText = (status) => {
        switch (status) {
            case "Pending":
                return "Chờ xác nhận";

            case "Confirmed":
                return "Đã xác nhận";

            case "Completed":
                return "Đã khám";

            case "Cancelled":
                return "Đã hủy";

            case "NoShow":
                return "Không đến";

            default:
                return status;
        }
    };

    const date = new Date(appointment.appointmentDate);

    return (
        <div className="appointment-card">
            <div className="appointment-card-top">
                <div>
                    <span className="appointment-code">
                        #{appointment.appointmentCode}
                    </span>

                    <h3>
                        BS. {appointment.doctorName}
                    </h3>

                    <p>
                        {appointment.departmentName}
                    </p>
                </div>

                <span
                    className={`appointment-status ${getStatusClass(
                        appointment.status
                    )}`}
                >
                    {getStatusText(appointment.status)}
                </span>
            </div>

            <div className="appointment-info">
                <div>
                    <span>📅</span>

                    <div>
                        <small>Ngày khám</small>

                        <strong>
                            {date.toLocaleDateString("vi-VN")}
                        </strong>
                    </div>
                </div>

                <div>
                    <span>🕐</span>

                    <div>
                        <small>Thời gian</small>

                        <strong>
                            {date.toLocaleTimeString(
                                "vi-VN",
                                {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                }
                            )}
                        </strong>
                    </div>
                </div>
            </div>

            {appointment.reason && (
                <div className="appointment-reason">
                    <strong>Lý do khám:</strong>{" "}
                    {appointment.reason}
                </div>
            )}

            <button
                className="appointment-detail-btn"
                onClick={() =>
                    navigate(
                        `/appointments/${appointment.appointmentId}`
                    )
                }
            >
                Xem chi tiết →
            </button>
        </div>
    );
}

export default AppointmentCard;