import { useState } from "react";

const initialForm = {
    departmentName: "",
    description: "",
    imageUrl: "",
    isActive: true,
};

function buildForm(department) {
    if (!department) return initialForm;

    return {
        departmentName: department.departmentName || "",
        description: department.description || "",
        imageUrl: department.imageUrl || "",
        isActive: department.isActive ?? true,
    };
}

function DepartmentForm({
    department,
    onSubmit,
    onCancel,
}) {
    const [form, setForm] = useState(() => buildForm(department));
    const [sourceDepartment, setSourceDepartment] = useState(department);

    // Đặt lại form khi đối tượng đang sửa thay đổi.
    if (sourceDepartment !== department) {
        setSourceDepartment(department);
        setForm(buildForm(department));
    }

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;

        setForm((prev) => ({
            ...prev,
            [name]: type === "checkbox" ? checked : value,
        }));
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        onSubmit(form);
    };

    return (
        <div className="card border-0 shadow-sm mb-4">
            <div className="card-header bg-white border-0 py-3">
                <h5 className="mb-0">
                    {department
                        ? "Chỉnh sửa khoa"
                        : "Thêm khoa mới"}
                </h5>
            </div>

            <div className="card-body">
                <form onSubmit={handleSubmit}>
                    <div className="row g-3">
                        <div className="col-md-6">
                            <label className="form-label">
                                Tên khoa <span className="text-danger">*</span>
                            </label>

                            <input
                                type="text"
                                name="departmentName"
                                className="form-control"
                                value={form.departmentName}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="col-md-6">
                            <label className="form-label">
                                URL hình ảnh
                            </label>

                            <input
                                type="text"
                                name="imageUrl"
                                className="form-control"
                                value={form.imageUrl}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="col-12">
                            <label className="form-label">
                                Mô tả
                            </label>

                            <textarea
                                name="description"
                                className="form-control"
                                rows="3"
                                value={form.description}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="col-12">
                            <div className="form-check">
                                <input
                                    type="checkbox"
                                    name="isActive"
                                    className="form-check-input"
                                    checked={form.isActive}
                                    onChange={handleChange}
                                    id="departmentActive"
                                />

                                <label
                                    className="form-check-label"
                                    htmlFor="departmentActive"
                                >
                                    Đang hoạt động
                                </label>
                            </div>
                        </div>

                        <div className="col-12">
                            <button className="btn btn-primary me-2">
                                {department ? "Cập nhật" : "Thêm khoa"}
                            </button>

                            {department && (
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

export default DepartmentForm;