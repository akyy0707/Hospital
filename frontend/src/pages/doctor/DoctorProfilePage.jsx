import { useEffect, useState } from "react";
import doctorService from "../../services/doctorService";

const emptyProfile = {
    fullName: "",
    phone: "",
    degree: "",
    position: "",
    specialization: "",
    experienceYears: 0,
    introduction: "",
};

function DoctorProfilePage() {
    const [profile, setProfile] = useState(null);
    const [form, setForm] = useState(emptyProfile);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    useEffect(() => {
        doctorService.getMine()
            .then((data) => {
                setProfile(data);
                setForm({
                    fullName: data.fullName || "",
                    phone: data.phone || "",
                    degree: data.degree || "",
                    position: data.position || "",
                    specialization: data.specialization || "",
                    experienceYears: data.experienceYears ?? 0,
                    introduction: data.introduction || "",
                });
            })
            .catch((err) => setError(err.response?.data?.message || "Không thể tải hồ sơ bác sĩ."))
            .finally(() => setLoading(false));
    }, []);

    const handleChange = (event) => {
        setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError("");
        setSuccess("");
        setSaving(true);

        try {
            const updated = await doctorService.updateMine({
                ...form,
                experienceYears: Number(form.experienceYears),
            });
            setProfile(updated);
            setSuccess("Đã cập nhật hồ sơ bác sĩ.");
        } catch (err) {
            setError(err.response?.data?.message || "Không thể cập nhật hồ sơ.");
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return <div className="text-center py-5"><div className="spinner-border text-primary" role="status" /></div>;
    }

    return (
        <>
            <div className="mb-4">
                <h1 className="h3 fw-bold mb-1">Hồ sơ bác sĩ</h1>
                <p className="text-secondary mb-0">Xem và cập nhật thông tin hồ sơ của bạn.</p>
            </div>
            {error && <div className="alert alert-danger">{error}</div>}
            {success && <div className="alert alert-success">{success}</div>}
            {profile && (
                <form className="bg-white border rounded p-3 p-lg-4" onSubmit={handleSubmit}>
                    <div className="row g-3">
                        <div className="col-md-6">
                            <label className="form-label" htmlFor="doctorFullName">Họ và tên</label>
                            <input id="doctorFullName" name="fullName" className="form-control" value={form.fullName} onChange={handleChange} required maxLength={150} />
                        </div>
                        <div className="col-md-6">
                            <label className="form-label" htmlFor="doctorPhone">Số điện thoại</label>
                            <input id="doctorPhone" name="phone" className="form-control" value={form.phone} onChange={handleChange} maxLength={20} />
                        </div>
                        <div className="col-md-6">
                            <label className="form-label">Email</label>
                            <input className="form-control" value={profile.email} disabled />
                        </div>
                        <div className="col-md-6">
                            <label className="form-label">Mã bác sĩ · Chuyên khoa</label>
                            <input className="form-control" value={`${profile.doctorCode} · ${profile.departmentName}`} disabled />
                        </div>
                        <div className="col-md-4">
                            <label className="form-label" htmlFor="doctorDegree">Học vị</label>
                            <input id="doctorDegree" name="degree" className="form-control" value={form.degree} onChange={handleChange} maxLength={100} />
                        </div>
                        <div className="col-md-4">
                            <label className="form-label" htmlFor="doctorPosition">Chức vụ</label>
                            <input id="doctorPosition" name="position" className="form-control" value={form.position} onChange={handleChange} maxLength={100} />
                        </div>
                        <div className="col-md-4">
                            <label className="form-label" htmlFor="doctorSpecialty">Chuyên môn</label>
                            <input id="doctorSpecialty" name="specialization" className="form-control" value={form.specialization} onChange={handleChange} maxLength={150} />
                        </div>
                        <div className="col-md-4">
                            <label className="form-label" htmlFor="doctorExperience">Số năm kinh nghiệm</label>
                            <input id="doctorExperience" name="experienceYears" type="number" min="0" max="80" className="form-control" value={form.experienceYears} onChange={handleChange} />
                        </div>
                        <div className="col-12">
                            <label className="form-label" htmlFor="doctorIntroduction">Giới thiệu</label>
                            <textarea id="doctorIntroduction" name="introduction" rows="4" className="form-control" value={form.introduction} onChange={handleChange} maxLength={2000} />
                        </div>
                        <div className="col-12">
                            <button className="btn btn-primary" type="submit" disabled={saving}>
                                {saving ? "Đang lưu..." : "Lưu hồ sơ"}
                            </button>
                        </div>
                    </div>
                </form>
            )}
        </>
    );
}

export default DoctorProfilePage;