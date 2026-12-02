import { useState } from "react";

const initialForm = {
    doctorId: "",
    dayOfWeek: "",
    startTime: "",
    endTime: "",
    durationMinutes: 30,
    session: "",
    maxPatients: 20,
    isActive: true,
};

const days = [
    { value: 0, label: "Chủ nhật" },
    { value: 1, label: "Thứ 2" },
    { value: 2, label: "Thứ 3" },
    { value: 3, label: "Thứ 4" },
    { value: 4, label: "Thứ 5" },
    { value: 5, label: "Thứ 6" },
    { value: 6, label: "Thứ 7" },
];

function buildForm(schedule, selectedDoctorId) {
    if (!schedule) {
        return {
            ...initialForm,
            doctorId: selectedDoctorId || "",
        };
    }

    return {
        doctorId: schedule.doctorId,
        dayOfWeek: schedule.dayOfWeek,
        startTime: schedule.startTime,
        endTime: schedule.endTime,
        durationMinutes: schedule.durationMinutes ?? 30,
        session: schedule.session || "",
        maxPatients: schedule.maxPatients ?? 20,
        isActive: schedule.isActive ?? true,
    };
}

function ScheduleForm({
    schedule,
    doctors,
    selectedDoctorId,
    onSubmit,
    onCancel,
}) {
    const [form, setForm] = useState(() => buildForm(schedule, selectedDoctorId));
    const [source, setSource] = useState({ schedule, selectedDoctorId });

    // Đặt lại form khi lịch đang sửa hoặc bác sĩ được chọn thay đổi.
    if (source.schedule !== schedule || source.selectedDoctorId !== selectedDoctorId) {
        setSource({ schedule, selectedDoctorId });
        setForm(buildForm(schedule, selectedDoctorId));
    }

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;

        setForm((prev) => ({
            ...prev,
            [name]:
                type === "checkbox" ? checked : value,
        }));
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        const data = {
            doctorId: Number(form.doctorId),
            dayOfWeek: Number(form.dayOfWeek),
            startTime: form.startTime,
            endTime: form.endTime,
            durationMinutes: Number(form.durationMinutes),
            session: form.session || null,
            maxPatients: Number(form.maxPatients),
            isActive: form.isActive,
        };

        onSubmit(data);
    };

    return (
        <div className="card border-0 shadow-sm mb-4">

            <div className="card-header bg-white border-0 py-3">
                <h5 className="mb-0">
                    {schedule
                        ? "Chỉnh sửa lịch làm việc"
                        : "Thêm lịch làm việc"}
                </h5>
            </div>

            <div className="card-body">

                <form onSubmit={handleSubmit}>

                    <div className="row g-3">

                        <div className="col-md-4">

                            <label className="form-label">
                                Bác sĩ *
                            </label>

                            <select
                                name="doctorId"
                                className="form-select"
                                value={form.doctorId}
                                onChange={handleChange}
                                required
                            >

                                <option value="">
                                    -- Chọn bác sĩ --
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

                        <div className="col-md-4">

                            <label className="form-label">
                                Ngày trong tuần *
                            </label>

                            <select
                                name="dayOfWeek"
                                className="form-select"
                                value={form.dayOfWeek}
                                onChange={handleChange}
                                required
                            >

                                <option value="">
                                    -- Chọn ngày --
                                </option>

                                {days.map((day) => (
                                    <option
                                        key={day.value}
                                        value={day.value}
                                    >
                                        {day.label}
                                    </option>
                                ))}

                            </select>

                        </div>

                        <div className="col-md-4">

                            <label className="form-label">
                                Ca làm việc
                            </label>

                            <input
                                type="text"
                                name="session"
                                className="form-control"
                                placeholder="Ví dụ: Buổi sáng"
                                value={form.session}
                                onChange={handleChange}
                            />

                        </div>

                        <div className="col-md-4">

                            <label className="form-label">
                                Giờ bắt đầu *
                            </label>

                            <input
                                type="time"
                                name="startTime"
                                className="form-control"
                                value={form.startTime}
                                onChange={handleChange}
                                required
                            />

                        </div>

                        <div className="col-md-4">

                            <label className="form-label">
                                Giờ kết thúc *
                            </label>

                            <input
                                type="time"
                                name="endTime"
                                className="form-control"
                                value={form.endTime}
                                onChange={handleChange}
                                required
                            />

                        </div>

                        <div className="col-md-4">

                            <label className="form-label">
                                Số bệnh nhân tối đa *
                            </label>

                            <input
                                type="number"
                                name="maxPatients"
                                className="form-control"
                                min="1"
                                value={form.maxPatients}
                                onChange={handleChange}
                                required
                            />

                        </div>

                        <div className="col-md-4">

                            <label className="form-label">
                                Thời lượng mỗi lượt (phút) *
                            </label>

                            <input
                                type="number"
                                name="durationMinutes"
                                className="form-control"
                                min="1"
                                max="480"
                                value={form.durationMinutes}
                                onChange={handleChange}
                                required
                            />

                        </div>

                        <div className="col-12">

                            <div className="form-check">

                                <input
                                    type="checkbox"
                                    name="isActive"
                                    id="scheduleActive"
                                    className="form-check-input"
                                    checked={form.isActive}
                                    onChange={handleChange}
                                />

                                <label
                                    className="form-check-label"
                                    htmlFor="scheduleActive"
                                >
                                    Lịch đang hoạt động
                                </label>

                            </div>

                        </div>

                        <div className="col-12">

                            <button className="btn btn-primary me-2">
                                {schedule
                                    ? "Cập nhật"
                                    : "Thêm lịch"}
                            </button>

                            {schedule && (
                                <button
                                    type="button"
                                    className="btn btn-secondary"
                                    onClick={onCancel}
                                >
                                    Hủy
                                </button>
                            )}

                        </div>

                    </div>

                </form>

            </div>

        </div>
    );
}

export default ScheduleForm;