import { useEffect, useState } from "react";

const initialForm = {
    username: "",
    email: "",
    password: "",
    fullName: "",
    departmentId: "",
    doctorCode: "",
    degree: "",
    position: "",
    specialization: "",
    experienceYears: "",
    introduction: "",
    consultationFee: "",
    isActive: true,
};

function DoctorForm({
    doctor,
    departments,
    onSubmit,
    onCancel,
}) {
    const [form, setForm] = useState(initialForm);

    useEffect(() => {
        if (doctor) {
            setForm({
                departmentId: doctor.departmentId ?? "",
                doctorCode: doctor.doctorCode ?? "",
                degree: doctor.degree ?? "",
                position: doctor.position ?? "",
                specialization:
                    doctor.specialization ?? "",
                experienceYears:
                    doctor.experienceYears ?? "",
                introduction:
                    doctor.introduction ?? "",
                consultationFee:
                    doctor.consultationFee ?? "",
                isActive: doctor.isActive ?? true,
            });
        } else {
            setForm(initialForm);
        }
    }, [doctor]);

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
            username: form.username,
            email: form.email,
            password: form.password,
            fullName: form.fullName,
            departmentId: Number(form.departmentId),
            doctorCode: form.doctorCode,
            degree: form.degree || null,
            position: form.position || null,
            specialization:
                form.specialization || null,
            experienceYears:
                form.experienceYears
                    ? Number(form.experienceYears)
                    : null,
            introduction:
                form.introduction || null,
            consultationFee:
                form.consultationFee
                    ? Number(form.consultationFee)
                    : null,
            isActive: form.isActive,
        };

        onSubmit(data);
    };

    return (
        <div className="card border-0 shadow-sm mb-4">

            <div className="card-header bg-white border-0 py-3">
                <h5 className="mb-0">
                    {doctor
                        ? "Chỉnh sửa thông tin bác sĩ"
                        : "Thêm bác sĩ"}
                </h5>
            </div>

            <div className="card-body">

                <form onSubmit={handleSubmit}>

                    <div className="row g-3">

                        {!doctor && (
                            <>
                                <div className="col-md-4">
                                    <label className="form-label">Tên đăng nhập *</label>
                                    <input type="text" name="username" className="form-control" value={form.username} onChange={handleChange} required />
                                </div>
                                <div className="col-md-4">
                                    <label className="form-label">Email *</label>
                                    <input type="email" name="email" className="form-control" value={form.email} onChange={handleChange} required />
                                </div>
                                <div className="col-md-4">
                                    <label className="form-label">Mật khẩu *</label>
                                    <input type="password" name="password" className="form-control" value={form.password} onChange={handleChange} required minLength={8} />
                                </div>
                                <div className="col-md-4">
                                    <label className="form-label">Họ và tên *</label>
                                    <input type="text" name="fullName" className="form-control" value={form.fullName} onChange={handleChange} required />
                                </div>
                            </>
                        )}

                        <div className="col-md-4">
                            <label className="form-label">
                                Khoa *
                            </label>

                            <select
                                name="departmentId"
                                className="form-select"
                                value={form.departmentId}
                                onChange={handleChange}
                                required
                            >
                                <option value="">
                                    -- Chọn khoa --
                                </option>

                                {departments.map((department) => (
                                    <option
                                        key={department.departmentId}
                                        value={department.departmentId}
                                    >
                                        {department.departmentName}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="col-md-4">
                            <label className="form-label">
                                Mã bác sĩ *
                            </label>

                            <input
                                type="text"
                                name="doctorCode"
                                className="form-control"
                                value={form.doctorCode}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="col-md-4">
                            <label className="form-label">
                                Học vị
                            </label>

                            <input
                                type="text"
                                name="degree"
                                className="form-control"
                                value={form.degree}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="col-md-4">
                            <label className="form-label">
                                Chức vụ
                            </label>

                            <input
                                type="text"
                                name="position"
                                className="form-control"
                                value={form.position}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="col-md-4">
                            <label className="form-label">
                                Chuyên môn
                            </label>

                            <input
                                type="text"
                                name="specialization"
                                className="form-control"
                                value={form.specialization}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="col-md-4">
                            <label className="form-label">
                                Số năm kinh nghiệm
                            </label>

                            <input
                                type="number"
                                min="0"
                                name="experienceYears"
                                className="form-control"
                                value={form.experienceYears}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="col-md-4">
                            <label className="form-label">
                                Phí khám
                            </label>

                            <input
                                type="number"
                                min="0"
                                name="consultationFee"
                                className="form-control"
                                value={form.consultationFee}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="col-12">
                            <label className="form-label">
                                Giới thiệu
                            </label>

                            <textarea
                                name="introduction"
                                className="form-control"
                                rows="3"
                                value={form.introduction}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="col-12">

                            <div className="form-check">

                                <input
                                    type="checkbox"
                                    name="isActive"
                                    className="form-check-input"
                                    id="doctorActive"
                                    checked={form.isActive}
                                    onChange={handleChange}
                                />

                                <label
                                    className="form-check-label"
                                    htmlFor="doctorActive"
                                >
                                    Bác sĩ đang hoạt động
                                </label>

                            </div>

                        </div>

                        <div className="col-12">

                            <button className="btn btn-primary me-2">
                                {doctor ? "Cập nhật" : "Thêm bác sĩ"}
                            </button>

                            {doctor && (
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

export default DoctorForm;