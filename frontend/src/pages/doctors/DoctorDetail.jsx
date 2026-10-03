import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import Header from "../../components/layout/Header";
import Footer from "../../components/layout/Footer";

import doctorService from "../../services/doctorService";

function DoctorDetail({ adminMode = false }) {
    const { id } = useParams();
    const navigate = useNavigate();

    const [doctor, setDoctor] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadDoctor = async () => {
            try {
                const data =
                    await doctorService.getById(id);

                setDoctor(data);
            } catch (error) {
                console.error(error);
            } finally {
                setLoading(false);
            }
        };

        loadDoctor();
    }, [id]);

    if (loading) {
        return (
            <>
                {!adminMode && <Header />}

                <div className={`${adminMode ? "" : "container"} py-5 text-center`}>
                    <div className="spinner-border text-primary" />
                </div>

                {!adminMode && <Footer />}
            </>
        );
    }

    if (!doctor) {
        return (
            <>
                {!adminMode && <Header />}

                <main className={`${adminMode ? "" : "container"} py-5`}>
                    <div className="alert alert-danger">
                        Không tìm thấy bác sĩ.
                    </div>
                </main>

                {!adminMode && <Footer />}
            </>
        );
    }

    return (
        <>
            {!adminMode && <Header />}

            <main className={`${adminMode ? "" : "container"} py-4`}>

                <button
                    className="btn btn-outline-secondary mb-4"
                    onClick={() => navigate(adminMode ? "/admin/doctors" : "/doctors")}
                >
                    ← Quay lại
                </button>

                <div className="card border-0 shadow-sm">

                    <div className="card-body p-4">

                        <div className="d-flex justify-content-between">

                            <div>
                                <h2 className="fw-bold mb-1">
                                    {doctor.doctorCode}
                                </h2>

                                <p className="text-muted">
                                    {doctor.position ||
                                        "Bác sĩ"}
                                </p>
                            </div>

                            {doctor.isActive ? (
                                <span className="badge bg-success-subtle text-success h-100">
                                    Đang hoạt động
                                </span>
                            ) : (
                                <span className="badge bg-secondary-subtle text-secondary h-100">
                                    Ngừng hoạt động
                                </span>
                            )}

                        </div>

                        <hr />

                        <div className="row g-4">

                            <div className="col-md-6">

                                <h5 className="fw-bold">
                                    Thông tin chuyên môn
                                </h5>

                                <p>
                                    <strong>Khoa:</strong>{" "}
                                    {doctor.departmentName ||
                                        `#${doctor.departmentId}`}
                                </p>

                                <p>
                                    <strong>Học vị:</strong>{" "}
                                    {doctor.degree ||
                                        "Chưa cập nhật"}
                                </p>

                                <p>
                                    <strong>Chuyên môn:</strong>{" "}
                                    {doctor.specialization ||
                                        "Chưa cập nhật"}
                                </p>

                                <p>
                                    <strong>Kinh nghiệm:</strong>{" "}
                                    {doctor.experienceYears ?? 0} năm
                                </p>

                                <p>
                                    <strong>Phí khám:</strong>{" "}
                                    {doctor.consultationFee
                                        ? Number(
                                            doctor.consultationFee
                                        ).toLocaleString("vi-VN") +
                                        " đ"
                                        : "Chưa cập nhật"}
                                </p>

                            </div>

                            <div className="col-md-6">

                                <h5 className="fw-bold">
                                    Giới thiệu
                                </h5>

                                <p className="text-muted">
                                    {doctor.introduction ||
                                        "Chưa có thông tin giới thiệu."}
                                </p>

                            </div>

                        </div>

                    </div>

                </div>

            </main>

            {!adminMode && <Footer />}
        </>
    );
}

export default DoctorDetail;