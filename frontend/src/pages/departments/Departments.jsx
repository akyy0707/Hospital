import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import Header from "../../components/layout/Header";
import Footer from "../../components/layout/Footer";

import DepartmentForm from "../../components/departments/DepartmentForm";
import DepartmentTable from "../../components/departments/DepartmentTable";

import departmentService from "../../services/departmentService";

function Departments() {
    const navigate = useNavigate();

    const [departments, setDepartments] = useState([]);
    const [editingDepartment, setEditingDepartment] =
        useState(null);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const loadDepartments = async () => {
        try {
            setLoading(true);
            setError("");

            const data = await departmentService.getAll();
            setDepartments(data);
        } catch (err) {
            console.error(err);
            setError("Không thể tải danh sách khoa.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadDepartments();
    }, []);

    const handleSubmit = async (data) => {
        try {
            if (editingDepartment) {
                await departmentService.update(
                    editingDepartment.departmentId,
                    data
                );
            } else {
                await departmentService.create(data);
            }

            setEditingDepartment(null);
            await loadDepartments();
        } catch (err) {
            console.error(err);

            alert(
                err.response?.data ||
                "Có lỗi xảy ra khi lưu thông tin."
            );
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Bạn có chắc muốn xóa khoa này?")) {
            return;
        }

        try {
            await departmentService.delete(id);
            await loadDepartments();
        } catch (err) {
            alert(
                err.response?.data ||
                "Không thể xóa khoa."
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
                            Quản lý khoa
                        </h2>

                        <p className="text-muted mb-0">
                            Quản lý các khoa và chuyên khoa trong bệnh viện
                        </p>
                    </div>

                    {error && (
                        <div className="alert alert-danger">
                            {error}
                        </div>
                    )}

                    <DepartmentForm
                        department={editingDepartment}
                        onSubmit={handleSubmit}
                        onCancel={() =>
                            setEditingDepartment(null)
                        }
                    />

                    {loading ? (
                        <div className="text-center py-5">
                            <div className="spinner-border text-primary" />
                        </div>
                    ) : (
                        <DepartmentTable
                            departments={departments}
                            onEdit={setEditingDepartment}
                            onDelete={handleDelete}
                            onView={(id) =>
                                navigate(`/departments/${id}`)
                            }
                        />
                    )}

                </div>
            </main>

            <Footer />
        </>
    );
}

export default Departments;