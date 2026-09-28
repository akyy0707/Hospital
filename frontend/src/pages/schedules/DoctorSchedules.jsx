import { useEffect, useState } from "react";

import Header from "../../components/layout/Header";
import Footer from "../../components/layout/Footer";

import ScheduleForm from "../../components/schedules/ScheduleForm";
import ScheduleTable from "../../components/schedules/ScheduleTable";

import doctorService from "../../services/doctorService";
import doctorScheduleService from "../../services/doctorScheduleService";

function DoctorSchedules() {
    const [doctors, setDoctors] = useState([]);
    const [schedules, setSchedules] = useState([]);

    const [selectedDoctorId, setSelectedDoctorId] =
        useState("");

    const [editingSchedule, setEditingSchedule] =
        useState(null);

    const [loading, setLoading] = useState(true);

    const loadDoctors = async () => {
        const data = await doctorService.getAll();
        setDoctors(data);
    };

    const loadSchedules = async () => {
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
    };

    useEffect(() => {
        loadDoctors();
    }, []);

    useEffect(() => {
        loadSchedules();
    }, [selectedDoctorId]);

    const handleSubmit = async (data) => {
        try {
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

            alert(
                error.response?.data ||
                "Không thể lưu lịch làm việc."
            );
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Xóa lịch làm việc này?")) {
            return;
        }

        try {
            await doctorScheduleService.delete(id);

            await loadSchedules();
        } catch (error) {
            alert(
                error.response?.data ||
                "Không thể xóa lịch."
            );
        }
    };

    return (
        <>
            <Header />

            <main className="container-fluid bg-light py-4">

                <div className="container">

                    <div className="mb-4">

                        <h2 className="fw-bold">
                            Lịch làm việc bác sĩ
                        </h2>

                        <p className="text-muted mb-0">
                            Quản lý lịch làm việc và thời gian khám
                            của bác sĩ
                        </p>

                    </div>

                    <div className="card border-0 shadow-sm mb-4">

                        <div className="card-body">

                            <label className="form-label fw-semibold">
                                Lọc theo bác sĩ
                            </label>

                            <select
                                className="form-select"
                                value={selectedDoctorId}
                                onChange={(e) =>
                                    setSelectedDoctorId(
                                        e.target.value
                                    )
                                }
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

                            </select>

                        </div>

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
                        <ScheduleTable
                            schedules={schedules}
                            onEdit={setEditingSchedule}
                            onDelete={handleDelete}
                        />
                    )}

                </div>

            </main>

            <Footer />
        </>
    );
}

export default DoctorSchedules;