import {
    LayoutDashboard,
    Users,
    Stethoscope,
    CalendarDays,
    CreditCard,
    Settings,
    Activity,
    X,
    Building2,
    Clock3,
    Bell,
    ShieldCheck,
    BriefcaseBusiness,
    Wallet,
    Newspaper,
    HeartPulse,
} from "lucide-react";
import { PERMISSIONS as P, hasAnyPermission } from "../../utils/permissions";

import "../../styles/admin/admin-sidebar.css";

// Mục menu hiện theo quyền; mục trỏ ra ngoài /admin mở trang chức năng tương ứng.
const menuItems = [
    { name: "Tổng quan", path: "/admin", icon: LayoutDashboard, permissions: [P.USERS_MANAGE] },
    { name: "Người dùng", path: "/admin/users", icon: Users, permissions: [P.USERS_MANAGE] },
    { name: "Phân quyền", path: "/admin/roles", icon: ShieldCheck, permissions: [P.ROLES_MANAGE] },
    { name: "Nhân sự & lương", path: "/hr", icon: BriefcaseBusiness, permissions: [P.STAFF_MANAGE, P.PAYROLL_MANAGE] },
    { name: "Kế toán thu/chi", path: "/accounting", icon: Wallet, permissions: [P.REPORTS_FINANCE, P.EXPENSES_MANAGE] },
    { name: "Tin tức", path: "/news", icon: Newspaper, permissions: [P.CONTENT_MANAGE] },
    { name: "Bài viết sức khỏe", path: "/health-articles", icon: HeartPulse, permissions: [P.CONTENT_MANAGE] },
    { name: "Thông báo", path: "/admin/notifications", icon: Bell, permissions: [P.NOTIFICATIONS_SEND] },
    { name: "Bác sĩ", path: "/admin/doctors", icon: Stethoscope, permissions: [P.CATALOG_MANAGE] },
    { name: "Chuyên khoa", path: "/admin/departments", icon: Building2, permissions: [P.CATALOG_MANAGE] },
    { name: "Lịch khám", path: "/admin/schedules", icon: CalendarDays, permissions: [P.SCHEDULES_MANAGE] },
    { name: "AppointmentSlot", path: "/admin/appointment-slots", icon: Clock3, permissions: [P.SCHEDULES_MANAGE] },
    { name: "Viện phí", path: "/admin/payments", icon: CreditCard, permissions: [P.BILLING_COLLECT] },
    { name: "Cài đặt", path: "/admin/settings", icon: Settings, permissions: [P.USERS_MANAGE] },
];

function AdminSidebar({
    isOpen,
    onClose,
    activePath,
    onNavigate,
}) {
    return (
        <>
            <div
                className={`sidebar-overlay ${isOpen ? "show" : ""
                    }`}
                onClick={onClose}
            />

            <aside
                className={`sidebar-wrapper d-flex flex-column p-3 text-white ${isOpen ? "show" : ""
                    }`}
            >
                <div className="d-flex align-items-center justify-content-between mb-4 mt-2 px-2">
                    <div className="d-flex align-items-center gap-2">
                        <div className="bg-primary rounded p-2 d-flex align-items-center justify-content-center">
                            <Activity size={24} />
                        </div>

                        <h4 className="mb-0 fw-bold fs-5">
                            MediCare
                            <span className="text-primary">
                                .
                            </span>
                        </h4>
                    </div>

                    <button
                        className="btn btn-link text-white d-lg-none p-0"
                        onClick={onClose}
                    >
                        <X size={24} />
                    </button>
                </div>

                <hr className="border-secondary opacity-25 mt-0 mb-4" />

                <ul className="nav nav-pills flex-column mb-auto">
                    {menuItems.filter((item) => hasAnyPermission(item.permissions)).map((item) => {
                        const Icon = item.icon;

                        return (
                            <li
                                className="nav-item"
                                key={item.path}
                            >
                                <button
                                    className={`nav-link-custom border-0 bg-transparent w-100 text-start ${activePath === item.path
                                        ? "active"
                                        : ""
                                        }`}
                                    onClick={() =>
                                        onNavigate(item.path)
                                    }
                                >
                                    <Icon size={20} />

                                    <span>{item.name}</span>
                                </button>
                            </li>
                        );
                    })}
                </ul>

                <div className="mt-auto pt-4">
                    <div className="p-3 bg-white bg-opacity-10 rounded-4 text-center">
                        <p className="fs-6 mb-2">
                            Cần hỗ trợ kỹ thuật?
                        </p>

                        <button className="btn btn-primary btn-sm w-100 rounded-pill fw-medium">
                            Liên hệ IT
                        </button>
                    </div>
                </div>
            </aside>
        </>
    );
}

export default AdminSidebar;