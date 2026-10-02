import { UserCircle } from "lucide-react";

import "../../styles/admin/patient-table.css";

function PatientTable({ patients = [] }) {
    return (
        <div className="card border-0 modern-shadow rounded-4">
            <div className="card-header bg-white border-0 py-4 px-4 d-flex justify-content-between align-items-center">
                <h5 className="mb-0 fw-bold fs-5">
                    Bệnh nhân mới tiếp nhận
                </h5>

                <button className="btn btn-light btn-sm text-primary fw-medium rounded-pill px-3">
                    Xem tất cả
                </button>
            </div>

            <div className="card-body p-0">
                <div className="table-responsive">
                    <table className="table table-hover table-custom mb-0 align-middle">
                        <thead className="bg-light">
                            <tr>
                                <th className="ps-4">
                                    Mã BN
                                </th>

                                <th>Họ và Tên</th>

                                <th>Khoa/Phòng</th>

                                <th>Ngày nhập viện</th>

                                <th>Trạng thái</th>

                                <th className="pe-4 text-end">
                                    Thao tác
                                </th>
                            </tr>
                        </thead>

                        <tbody>
                            {patients.map((patient) => (
                                <tr key={patient.id}>
                                    <td className="ps-4">
                                        <span className="text-primary fw-semibold">
                                            {patient.id}
                                        </span>
                                    </td>

                                    <td>
                                        <div className="d-flex align-items-center gap-2">
                                            <div className="bg-secondary bg-opacity-10 rounded-circle p-1">
                                                <UserCircle
                                                    size={24}
                                                    className="text-secondary"
                                                />
                                            </div>

                                            {patient.name}
                                        </div>
                                    </td>

                                    <td>
                                        {patient.dept}
                                    </td>

                                    <td>
                                        {patient.date}
                                    </td>

                                    <td>
                                        <span
                                            className={`badge rounded-pill fw-medium px-3 py-2 ${patient.statusClass}`}
                                        >
                                            {patient.status}
                                        </span>
                                    </td>

                                    <td className="pe-4 text-end">
                                        <button className="btn btn-sm btn-outline-secondary rounded-pill">
                                            Chi tiết
                                        </button>
                                    </td>
                                </tr>
                            ))}

                            {patients.length === 0 && (
                                <tr>
                                    <td
                                        colSpan="6"
                                        className="text-center py-5 text-muted"
                                    >
                                        Chưa có dữ liệu
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}

export default PatientTable;