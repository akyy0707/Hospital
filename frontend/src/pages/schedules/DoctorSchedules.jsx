import { useEffect, useState, useCallback } from "react";

import ScheduleForm from "../../components/schedules/ScheduleForm";
import ScheduleTable from "../../components/schedules/ScheduleTable";
import Pagination from "../../components/Pagination";

import doctorService from "../../services/doctorService";
import doctorScheduleService from "../../services/doctorScheduleService";
import AppSelect from "../../components/AppSelect";
import Pagination from "../../components/Pagination";

const PAGE_SIZE = 10;

function DoctorSchedules() {
    const [doctors, setDoctors] = useState([]);
    const [schedules, setSchedules] = useState([]);

    const [selectedDoctorId, setSelectedDoctorId] =
        useState("");

    const [editingSchedule, setEditingSchedule] =
        useState(null);

    const [loading, setLoading] = useState(true);
    const [statusFilter, setStatusFilter] = useState("All");
<<<<<<< HEAD
    const [currentPage, setCurrentPage] = useState(1);
=======
    const [daySort, setDaySort] = useState("asc");
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
>>>>>>> 1d7d84e2b3fe1261683c47a34ca359186bf80873
    const [rejectingSchedule, setRejectingSchedule] = useState(null);
    const [rejectionReason, setRejectionReason] = useState("");
    const [error, setError] = useState("");

    const loadDoctors = useCallback(async () => {
        const data = await doctorService.getAll();
        setDoctors(data);
    }, []);

    useEffect(() => {
        const run = async () => {
            await loadDoctors();
        };
        run();
    }, [loadDoctors]);

    const loadSchedules = useCallback(async () => {
        try {
            setLoading(true);

            let data;

            if (selectedDoctorId) {
                data =
                    await doctorScheduleService.getByDoctorId(
                        selectedDoctorId
                    );
            } else {
                data =
                    await doctorScheduleService.getAll();
            }

            setSchedules(data);
        } catch (error) {
            console.error(error);
            alert("Không thể tải lịch làm việc.");
        } finally {
            setLoading(false);
        }
    }, [selectedDoctorId]);

    useEffect(() => {
        const run = async () => {
            await loadSchedules();
        };
        run();
    }, [loadSchedules]);



    const handleSubmit = async (data) => {
        try {
            setError("");
            if (editingSchedule) {
                await doctorScheduleService.update(
                    editingSchedule.scheduleId,
                    data
                );
            } else {
                await doctorScheduleService.create(data);
            }

            setEditingSchedule(null);

            await loadSchedules();
        } catch (error) {
            console.error(error);
            setError(error.response?.data?.message || "Không thể lưu lịch làm việc.");
        }
    };

    const handleApprove = async (id) => {
        try {
            await doctorScheduleService.approve(id);
            await loadSchedules();
        } catch (error) {
            setError(error.response?.data?.message || "Không thể duyệt lịch.");
        }
    };

    const handleReject = async (event) => {
        event.preventDefault();
        if (!rejectingSchedule) {
            return;
        }

        try {
            await doctorScheduleService.reject(rejectingSchedule.scheduleId, rejectionReason);
            setRejectingSchedule(null);
            setRejectionReason("");
            await loadSchedules();
        } catch (error) {
            setError(error.response?.data?.message || "Không thể từ chối lịch.");
        }
    };

    const handleCancel = async (id) => {
        if (!window.confirm("Hủy lịch này? Các slot chưa đặt sẽ không còn khả dụng.")) {
            return;
        }
        try {
            await doctorScheduleService.cancel(id);
            await loadSchedules();
        } catch (error) {
            setError(error.response?.data?.message || "Không thể hủy lịch.");
        }
    };

<<<<<<< HEAD
    const filteredSchedules = schedules.filter((schedule) =>
        statusFilter === "All" || schedule.status === statusFilter
    );
    const totalPages = Math.ceil(filteredSchedules.length / PAGE_SIZE);
    const displayPage = Math.min(currentPage, Math.max(totalPages, 1));
    const pageSchedules = filteredSchedules.slice(
        (displayPage - 1) * PAGE_SIZE,
        displayPage * PAGE_SIZE
    );
=======
    const filteredSchedules = schedules
        .filter((schedule) => statusFilter === "All" || schedule.status === statusFilter)
        .sort((a, b) => {
            const dayOrder = daySort === "asc" ? a.dayOfWeek - b.dayOfWeek : b.dayOfWeek - a.dayOfWeek;
            return dayOrder || a.startTime.localeCompare(b.startTime);
        });
    const totalPages = Math.max(1, Math.ceil(filteredSchedules.length / pageSize));
    const currentPage = Math.min(page, totalPages);
    const pageSchedules = filteredSchedules.slice((currentPage - 1) * pageSize, currentPage * pageSize);
>>>>>>> 1d7d84e2b3fe1261683c47a34ca359186bf80873
    return (
        <main className="container-fluid bg-light py-4">

            <div className="container">

                <div className="mb-4">

                    <h2 className="fw-bold">
                        Lịch làm việc bác sĩ
                    </h2>

                    <p className="text-muted mb-0">
                        Duyệt yêu cầu, chỉnh sửa lịch làm việc và quản lý trạng thái.
                    </p>

                </div>

                {error && <div className="alert alert-danger">{error}</div>}

                <div className="card border-0 shadow-sm mb-4">

                    <div className="card-body">

                        <label className="form-label fw-semibold">
                            Lọc theo bác sĩ
                        </label>

                        <AppSelect
                            value={selectedDoctorId}
<<<<<<< HEAD
                            onChange={(e) =>
                                {
                                    setSelectedDoctorId(e.target.value);
                                    setCurrentPage(1);
                                }
                            }
=======
                            onChange={(e) => {
                                setSelectedDoctorId(e.target.value);
                                setPage(1);
                            }}
>>>>>>> 1d7d84e2b3fe1261683c47a34ca359186bf80873
                        >

                            <option value="">
                                Tất cả bác sĩ
                            </option>

                            {doctors.map((doctor) => (
                                <option
                                    key={doctor.doctorId}
                                    value={doctor.doctorId}
                                >
                                    {doctor.doctorCode} -
                                    {" "}
                                    {doctor.specialization ||
                                        `Doctor #${doctor.doctorId}`}
                                </option>
                            ))}

                        </AppSelect>

                    </div>

                </div>

                <div className="mb-3" style={{ maxWidth: 280 }}>
                    <label className="form-label fw-semibold" htmlFor="doctor-schedule-sort">Sắp xếp theo ngày</label>
                    <AppSelect
                        id="doctor-schedule-sort"
                        value={daySort}
                        onChange={(event) => {
                            setDaySort(event.target.value);
                            setPage(1);
                        }}
                    >
                        <option value="asc">Thứ trong tuần: tăng dần</option>
                        <option value="desc">Thứ trong tuần: giảm dần</option>
                    </AppSelect>
                </div>

                <div className="d-flex flex-wrap gap-2 mb-3" role="group" aria-label="Lọc trạng thái lịch">
                    {[
                        ["All", "Tất cả"],
                        ["Pending", "Chờ duyệt"],
                        ["Approved", "Đã duyệt"],
                        ["Rejected", "Từ chối"],
                        ["Cancelled", "Đã hủy"],
                    ].map(([status, label]) => (
                        <button
                            key={status}
                            type="button"
                            className={`btn btn-sm ${statusFilter === status ? "btn-primary" : "btn-outline-secondary"}`}
                            onClick={() => {
                                setStatusFilter(status);
<<<<<<< HEAD
                                setCurrentPage(1);
=======
                                setPage(1);
>>>>>>> 1d7d84e2b3fe1261683c47a34ca359186bf80873
                            }}
                        >
                            {label}
                        </button>
                    ))}
                </div>

                <ScheduleForm
                    schedule={editingSchedule}
                    doctors={doctors}
                    selectedDoctorId={
                        selectedDoctorId
                    }
                    onSubmit={handleSubmit}
                    onCancel={() =>
                        setEditingSchedule(null)
                    }
                />

                {loading ? (
                    <div className="text-center py-5">

                        <div className="spinner-border text-primary" />

                    </div>
                ) : (
<<<<<<< HEAD
                    <>
                        <ScheduleTable
                            schedules={pageSchedules}
                            indexOffset={(displayPage - 1) * PAGE_SIZE}
                            onEdit={setEditingSchedule}
                            onApprove={handleApprove}
                            onReject={setRejectingSchedule}
                            onCancel={handleCancel}
                        />
                        <Pagination
                            currentPage={displayPage}
                            pageSize={PAGE_SIZE}
                            totalItems={filteredSchedules.length}
                            onPageChange={setCurrentPage}
                            ariaLabel="Phân trang lịch khám"
                            itemLabel="lịch khám"
                        />
                    </>
=======
                    <ScheduleTable
                        schedules={pageSchedules}
                        onEdit={setEditingSchedule}
                        onApprove={handleApprove}
                        onReject={setRejectingSchedule}
                        onCancel={handleCancel}
                    />
>>>>>>> 1d7d84e2b3fe1261683c47a34ca359186bf80873
                )}
                {!loading && (
                    <Pagination
                        totalItems={filteredSchedules.length}
                        page={currentPage}
                        pageSize={pageSize}
                        onPageChange={setPage}
                        onPageSizeChange={setPageSize}
                        label="lịch bác sĩ"
                    />
                )}

            </div>

            {rejectingSchedule && (
                <>
                    <div className="modal-backdrop show" onClick={() => setRejectingSchedule(null)} />
                    <div className="modal show d-block" role="dialog" aria-modal="true" aria-labelledby="rejectScheduleTitle">
                        <div className="modal-dialog modal-dialog-centered">
                            <form className="modal-content" onSubmit={handleReject}>
                                <div className="modal-header">
                                    <h2 className="modal-title fs-5" id="rejectScheduleTitle">Từ chối lịch làm việc</h2>
                                    <button type="button" className="btn-close" aria-label="Đóng" onClick={() => setRejectingSchedule(null)} />
                                </div>
                                <div className="modal-body">
                                    <label className="form-label" htmlFor="scheduleRejectionReason">Lý do từ chối</label>
                                    <textarea id="scheduleRejectionReason" className="form-control" rows="4" value={rejectionReason} onChange={(event) => setRejectionReason(event.target.value)} required minLength={1} maxLength={500} />
                                </div>
                                <div className="modal-footer">
                                    <button type="button" className="btn btn-outline-secondary" onClick={() => setRejectingSchedule(null)}>Đóng</button>
                                    <button type="submit" className="btn btn-danger" disabled={!rejectionReason.trim()}>Từ chối lịch</button>
                                </div>
                            </form>
                        </div>
                    </div>
                </>
            )}
        </main>
    );
}

export default DoctorSchedules;