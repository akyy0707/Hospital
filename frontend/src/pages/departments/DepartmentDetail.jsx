import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import Header from "../../components/layout/Header";
import Footer from "../../components/layout/Footer";

import departmentService from "../../services/departmentService";

function DepartmentDetail({ adminMode = false }) {
    const { id } = useParams();
    const navigate = useNavigate();

    const [department, setDepartment] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadDepartment = async () => {
            try {
                const data =
                    await departmentService.getById(id);

                setDepartment(data);
            } catch (error) {
                console.error(error);
            } finally {
                setLoading(false);
            }
        };

        loadDepartment();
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

    if (!department) {
        return (
            <>
                {!adminMode && <Header />}

                <div className={`${adminMode ? "" : "container"} py-5`}>
                    <div className="alert alert-danger">
                        Không tìm thấy khoa.
                    </div>
                </div>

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
                    onClick={() => navigate(adminMode ? "/admin/departments" : "/departments")}
                >
                    ← Quay lại
                </button>

                <div className="card border-0 shadow-sm">
                    <div className="card-body p-4">

                        <h2 className="fw-bold">
                            {department.departmentName}
                        </h2>

                        <p className="text-muted">
                            {department.description ||
                                "Chưa có mô tả"}
                        </p>

                        <hr />

                        <div className="row g-3">

                            <div className="col-md-4">
                                <div className="border rounded p-3">
                                    <div className="text-muted">
                                        Số bác sĩ
                                    </div>

                                    <h4 className="mb-0">
                                        {department.doctorCount ?? 0}
                                    </h4>
                                </div>
                            </div>

                            <div className="col-md-4">
                                <div className="border rounded p-3">
                                    <div className="text-muted">
                                        Trạng thái
                                    </div>

                                    <h5 className="mb-0 mt-1">
                                        {department.isActive
                                            ? "Đang hoạt động"
                                            : "Ngừng hoạt động"}
                                    </h5>
                                </div>
                            </div>

                            <div className="col-md-4">
                                <div className="border rounded p-3">
                                    <div className="text-muted">
                                        Department ID
                                    </div>

                                    <h5 className="mb-0 mt-1">
                                        {department.departmentId}
                                    </h5>
                                </div>
                            </div>

                        </div>

                    </div>
                </div>

            </main>

            {!adminMode && <Footer />}
        </>
    );
}

export default DepartmentDetail;