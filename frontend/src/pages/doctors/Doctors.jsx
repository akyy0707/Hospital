import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";

import DoctorForm from "../../components/doctors/DoctorForm";
import DoctorTable from "../../components/doctors/DoctorTable";
import Pagination from "../../components/Pagination";

import doctorService from "../../services/doctorService";
import departmentService from "../../services/departmentService";

function Doctors() {
    const navigate = useNavigate();

    const [doctors, setDoctors] = useState([]);
    const [departments, setDepartments] =
        useState([]);

    const [editingDoctor, setEditingDoctor] =
        useState(null);

    const [loading, setLoading] = useState(true);
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    const loadData = useCallback(async () => {
        try {
            setLoading(true);

            const [
                doctorData,
                departmentData,
            ] = await Promise.all([
                doctorService.getAll(),
                departmentService.getAll(),
            ]);

            setDoctors(doctorData);
            setDepartments(departmentData);
        } catch (error) {
            console.error(error);
            alert("Không thể tải dữ liệu.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const run = async () => {
            await loadData();
        };
        run();
    }, [loadData]);


    const totalPages = Math.max(1, Math.ceil(doctors.length / pageSize));
    const displayPage = Math.min(currentPage, Math.max(totalPages, 1));
    const pageDoctors = doctors.slice(
        (displayPage - 1) * pageSize,
        displayPage * pageSize
    );

    const handleSubmit = async (data) => {
        try {
            if (editingDoctor) {
                await doctorService.update(
                    editingDoctor.doctorId,
                    data
                );
            } else {
                await doctorService.create(data);
            }

            setEditingDoctor(null);
            await loadData();
        } catch (error) {
            console.error(error);

            alert(
                error.response?.data ||
                "Không thể lưu bác sĩ."
            );
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Xóa bác sĩ này?")) {
            return;
        }

        try {
            await doctorService.delete(id);
            await loadData();
        } catch (error) {
            alert(
                error.response?.data ||
                "Không thể xóa bác sĩ."
            );
        }
    };

    return (
        <main className="container-fluid bg-light py-4">

            <div className="container">

                <div className="mb-4">
                    <h2 className="fw-bold">
                        Quản lý bác sĩ
                    </h2>

                    <p className="text-muted">
                        Quản lý hồ sơ và thông tin chuyên môn
                        của bác sĩ
                    </p>
                </div>

                <DoctorForm
                    doctor={editingDoctor}
                    departments={departments}
                    onSubmit={handleSubmit}
                    onCancel={() =>
                        setEditingDoctor(null)
                    }
                />

                {loading ? (
                    <div className="text-center py-5">
                        <div className="spinner-border text-primary" />
                    </div>
                ) : (
                    <>
                        <DoctorTable
                            doctors={pageDoctors}
                            indexOffset={(displayPage - 1) * pageSize}
                            onEdit={setEditingDoctor}
                            onDelete={handleDelete}
                            onView={(id) =>
                                navigate(`/admin/doctors/${id}`)
                            }
                        />
                        <Pagination
                            totalItems={doctors.length}
                            page={displayPage}
                            pageSize={pageSize}
                            onPageChange={setCurrentPage}
                            onPageSizeChange={setPageSize}
                            label="bác sĩ"
                        />
                    </>
                )}

            </div>
        </main>
    );
}

export default Doctors;