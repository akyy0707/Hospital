import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import Header from "../../components/layout/Header";
import Footer from "../../components/layout/Footer";
import departmentService from "../../services/departmentService";

function Departments() {
    const [departments, setDepartments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const loadDepartments = async () => {
            try {
                const data = await departmentService.getAll();
                setDepartments(
                    Array.isArray(data)
                        ? data.filter((department) => department.isActive)
                        : []
                );
            } catch (err) {
                console.error(err);
                setError("Không thể tải danh sách chuyên khoa.");
            } finally {
                setLoading(false);
            }
        };

        loadDepartments();
    }, []);

    return (
        <>
            <Header />

            <main className="container py-5">
                <div className="mb-4">
                    <span className="text-primary fw-semibold">
                        KHÁM CHỮA BỆNH
                    </span>
                    <h1 className="fw-bold mt-2 mb-2">
                        Danh sách chuyên khoa
                    </h1>
                    <p className="text-secondary mb-0">
                        Tìm hiểu các chuyên khoa đang hoạt động tại HealHub.
                    </p>
                </div>

                {error && <div className="alert alert-danger">{error}</div>}

                {loading ? (
                    <div className="text-center text-secondary py-5">
                        <div className="spinner-border text-primary" role="status" />
                        <p className="mt-3 mb-0">Đang tải danh sách chuyên khoa...</p>
                    </div>
                ) : departments.length === 0 ? (
                    <div className="alert alert-light border">
                        Chưa có chuyên khoa đang hoạt động.
                    </div>
                ) : (
                    <div className="row g-4">
                        {departments.map((department) => (
                            <div
                                className="col-md-6 col-lg-4"
                                key={department.departmentId}
                            >
                                <Link
                                    to={`/departments/${department.departmentId}`}
                                    className="card h-100 border-0 shadow-sm text-dark text-decoration-none"
                                >
                                    <div className="card-body p-4">
                                        <div className="d-flex gap-3">
                                            <div className="bg-primary-subtle rounded-3 p-3 flex-shrink-0">
                                                <i className="bi bi-hospital fs-2 text-primary" />
                                            </div>
                                            <div>
                                                <h5 className="fw-bold">
                                                    {department.departmentName}
                                                </h5>
                                                {department.description && (
                                                    <p className="text-secondary">
                                                        {department.description}
                                                    </p>
                                                )}
                                                <span className="text-primary fw-semibold">
                                                    Xem chi tiết
                                                    <i className="bi bi-arrow-right ms-2" />
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </Link>
                            </div>
                        ))}
                    </div>
                )}
            </main>


            <Footer />
        </>
    );
}

export default Departments;