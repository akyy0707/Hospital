import { useEffect, useState, useCallback } from "react";
import { CalendarDays } from "lucide-react";

import StatsGrid from "../../components/admin/StatsGrid";
import PatientTable from "../../components/admin/PatientTable";

import adminService from "../../services/adminService";

function AdminDashboard() {
    const [stats, setStats] = useState(null);
    const [patients, setPatients] = useState([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");


    const loadDashboard = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const data =
                await adminService.getDashboardStats();

            setStats(data.stats ?? data);
            setPatients(data.patients ?? []);
        } catch (err) {
            console.error(err);

            setError(
                err.response?.data?.message ||
                    "Không thể tải dữ liệu dashboard."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const run = async () => {
            await loadDashboard();
        };
        run();
    }, [loadDashboard]);

    if (loading) {
        return (
            <div className="d-flex justify-content-center align-items-center py-5">
                <div
                    className="spinner-border text-primary"
                    role="status"
                />
            </div>
        );
    }

    return (
        <>
            <div className="d-flex justify-content-between align-items-end mb-4">
                <div>
                    <h2 className="fw-bold mb-1 fs-3">
                        Tổng quan bệnh viện
                    </h2>

                    <p className="text-muted mb-0">
                        Theo dõi các chỉ số hoạt động trong
                        ngày hôm nay.
                    </p>
                </div>

                <button className="btn btn-primary d-none d-md-flex align-items-center gap-2 rounded-pill px-4 shadow-sm">
                    <CalendarDays size={18} />

                    <span>Lập báo cáo</span>
                </button>
            </div>

            {error && (
                <div className="alert alert-danger">
                    {error}
                </div>
            )}

            <StatsGrid stats={stats} />

            <PatientTable patients={patients} />
        </>
    );
}

export default AdminDashboard;