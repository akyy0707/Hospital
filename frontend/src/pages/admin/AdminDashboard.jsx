import { useCallback, useEffect, useState } from "react";
import {
    Activity,
    ArrowRight,
    BadgeCheck,
    BriefcaseBusiness,
    Building2,
    CalendarDays,
    CreditCard,
    Newspaper,
    ShieldCheck,
    Stethoscope,
    Users,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import adminService from "../../services/adminService";
import { getApiErrorMessage } from "../../services/api";
import { PERMISSIONS as P, hasAnyPermission, hasPermission, getStoredUser } from "../../utils/permissions";
import "../../styles/admin/admin-dashboard.css";

const numberFormatter = new Intl.NumberFormat("vi-VN");
const dateFormatter = new Intl.DateTimeFormat("vi-VN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
});

const shortcuts = [
    {
        label: "Người dùng",
        description: "Tài khoản và quyền truy cập",
        path: "/admin/users",
        permission: [P.USERS_MANAGE],
        icon: Users,
        tone: "blue",
    },
    {
        label: "Danh mục bác sĩ",
        description: "Hồ sơ bác sĩ trong bệnh viện",
        path: "/admin/doctors",
        permission: [P.CATALOG_MANAGE],
        icon: Stethoscope,
        tone: "teal",
    },
    {
        label: "Chuyên khoa",
        description: "Quản lý khoa và dịch vụ",
        path: "/admin/departments",
        permission: [P.CATALOG_MANAGE],
        icon: Building2,
        tone: "purple",
    },
    {
        label: "Lịch khám",
        description: "Lịch bác sĩ và khung giờ",
        path: "/admin/schedules",
        permission: [P.SCHEDULES_MANAGE],
        icon: CalendarDays,
        tone: "amber",
    },
    {
        label: "Nhân sự",
        description: "Hồ sơ nhân viên và lịch trực",
        path: "/hr",
        permission: [P.STAFF_MANAGE, P.PAYROLL_MANAGE, P.STAFF_SCHEDULES_MANAGE, P.DOCTOR_SCHEDULES_MANAGE],
        icon: BriefcaseBusiness,
        tone: "green",
    },
    {
        label: "Tài chính",
        description: "Theo dõi báo cáo thu chi",
        path: "/accounting",
        permission: [P.REPORTS_FINANCE, P.EXPENSES_MANAGE],
        icon: CreditCard,
        tone: "rose",
    },
    {
        label: "Tin tức & nội dung",
        description: "Cập nhật nội dung công khai",
        path: "/news",
        permission: [P.CONTENT_MANAGE],
        icon: Newspaper,
        tone: "teal",
    },
    {
        label: "Phân quyền",
        description: "Vai trò và quyền hệ thống",
        path: "/admin/roles",
        permission: [P.ROLES_MANAGE],
        icon: ShieldCheck,
        tone: "purple",
    },
];

const metrics = [
    {
        key: "totalPatients",
        label: "Bệnh nhân",
        detail: "Hồ sơ đã đăng ký",
        icon: Activity,
        tone: "blue",
    },
    {
        key: "totalDoctors",
        label: "Bác sĩ",
        detail: "Đội ngũ chuyên môn",
        icon: Stethoscope,
        tone: "teal",
    },
    {
        key: "totalUsers",
        label: "Tài khoản",
        detail: "Tổng tài khoản hệ thống",
        icon: Users,
        tone: "purple",
    },
    {
        key: "activeUsers",
        label: "Đang hoạt động",
        detail: "Tài khoản đang sử dụng",
        icon: BadgeCheck,
        tone: "green",
    },
];

function AdminDashboard() {
    const [stats, setStats] = useState(null);
    const canViewStats = hasPermission(P.USERS_MANAGE);
    const [loading, setLoading] = useState(canViewStats);
    const [error, setError] = useState("");
    const navigate = useNavigate();
    const user = getStoredUser();
    const name = user?.fullName || user?.FullName || "Quản trị viên";

    const fetchDashboard = useCallback(() => adminService.getDashboardStats(), []);

    useEffect(() => {
        if (!canViewStats) return undefined;

        let isCurrent = true;
        fetchDashboard()
            .then((data) => {
                if (isCurrent) setStats(data);
            })
            .catch((err) => {
                if (isCurrent) setError(getApiErrorMessage(err, "Không thể tải dữ liệu tổng quan."));
            })
            .finally(() => {
                if (isCurrent) setLoading(false);
            });

        return () => {
            isCurrent = false;
        };
    }, [canViewStats, fetchDashboard]);

    const retryDashboard = async () => {
        setLoading(true);
        setError("");
        try {
            setStats(await fetchDashboard());
        } catch (err) {
            setError(getApiErrorMessage(err, "Không thể tải dữ liệu tổng quan."));
        } finally {
            setLoading(false);
        }
    };

    const visibleShortcuts = shortcuts.filter(({ permission }) => hasAnyPermission(permission));
    const inactiveUsers = stats?.inactiveUsers;
    const activePercent = stats?.totalUsers
        ? Math.round((stats.activeUsers / stats.totalUsers) * 100)
        : 0;

    return (
        <div className="admin-dashboard">
            <section className="admin-dashboard-hero">
                <div className="admin-dashboard-hero-copy">
                    <span className="admin-dashboard-eyebrow">
                        <Activity size={15} aria-hidden="true" />
                        BẢNG ĐIỀU KHIỂN
                    </span>
                    <h1>Xin chào, {name}</h1>
                    <p>Quản lý hoạt động và các tiện ích của bệnh viện tại một nơi.</p>
                </div>
                <div className="admin-dashboard-date">
                    <CalendarDays size={18} aria-hidden="true" />
                    <span>{dateFormatter.format(new Date())}</span>
                </div>
                <div className="admin-dashboard-hero-orb" aria-hidden="true" />
            </section>

            <section className="admin-dashboard-section" aria-labelledby="admin-stats-title">
                <div className="admin-dashboard-section-heading">
                    <div>
                        <span className="admin-dashboard-kicker">TỔNG QUAN</span>
                        <h2 id="admin-stats-title">Chỉ số hệ thống</h2>
                    </div>
                    {stats && (
                        <span className="admin-dashboard-updated">
                            <span aria-hidden="true" />
                            Dữ liệu hiện tại
                        </span>
                    )}
                </div>

                {error && (
                    <div className="admin-dashboard-error" role="alert">
                        <span>{error}</span>
                        <button type="button" onClick={retryDashboard}>Thử lại</button>
                    </div>
                )}

                {canViewStats ? (
                    <div className="admin-dashboard-metrics">
                        {metrics.map(({ key, label, detail, icon: Icon, tone }) => (
                            <article className="admin-metric-card" key={key}>
                                <div className={`admin-metric-icon admin-metric-icon--${tone}`}>
                                    <Icon size={20} aria-hidden="true" />
                                </div>
                                <div className="admin-metric-copy">
                                    <span>{label}</span>
                                    <strong aria-live="polite">
                                        {loading
                                            ? "…"
                                            : stats?.[key] == null
                                                ? "—"
                                                : numberFormatter.format(stats[key])}
                                    </strong>
                                    <small>{detail}</small>
                                </div>
                            </article>
                        ))}
                    </div>
                ) : (
                    <div className="admin-dashboard-no-stats">
                        <ShieldCheck size={20} aria-hidden="true" />
                        <span>Bạn có thể truy cập các chức năng được phân quyền bên dưới.</span>
                    </div>
                )}
            </section>

            {canViewStats && stats && !loading && (
                <section className="admin-account-summary" aria-label="Tình trạng tài khoản">
                    <div className="admin-account-summary-copy">
                        <div className="admin-metric-icon admin-metric-icon--green">
                            <Users size={20} aria-hidden="true" />
                        </div>
                        <div>
                            <h2>Tình trạng tài khoản</h2>
                            <p>Tỷ lệ tài khoản đang hoạt động trên toàn hệ thống</p>
                        </div>
                    </div>
                    <div className="admin-account-summary-numbers">
                        <strong>{activePercent}%</strong>
                        <span>{numberFormatter.format(stats.activeUsers ?? 0)} đang hoạt động</span>
                        <span>{numberFormatter.format(inactiveUsers ?? 0)} chưa hoạt động</span>
                    </div>
                    <div
                        className="admin-account-progress"
                        role="progressbar"
                        aria-label="Tỷ lệ tài khoản đang hoạt động"
                        aria-valuemin="0"
                        aria-valuemax="100"
                        aria-valuenow={activePercent}
                    >
                        <span style={{ width: `${activePercent}%` }} />
                    </div>
                </section>
            )}

            <section className="admin-dashboard-section admin-dashboard-shortcuts" aria-labelledby="admin-shortcuts-title">
                <div className="admin-dashboard-section-heading">
                    <div>
                        <span className="admin-dashboard-kicker">THAO TÁC</span>
                        <h2 id="admin-shortcuts-title">Truy cập nhanh</h2>
                    </div>
                </div>
                {visibleShortcuts.length ? (
                    <div className="admin-shortcut-grid">
                        {visibleShortcuts.map(({ label, description, path, icon: Icon, tone }) => (
                            <button
                                type="button"
                                className="admin-shortcut-card"
                                key={path}
                                onClick={() => navigate(path)}
                            >
                                <span className={`admin-shortcut-icon admin-metric-icon--${tone}`}>
                                    <Icon size={19} aria-hidden="true" />
                                </span>
                                <span className="admin-shortcut-copy">
                                    <strong>{label}</strong>
                                    <small>{description}</small>
                                </span>
                                <ArrowRight className="admin-shortcut-arrow" size={18} aria-hidden="true" />
                            </button>
                        ))}
                    </div>
                ) : (
                    <p className="admin-dashboard-no-stats">Chưa có chức năng nào được cấp quyền.</p>
                )}
            </section>
        </div>
    );
}

export default AdminDashboard;
