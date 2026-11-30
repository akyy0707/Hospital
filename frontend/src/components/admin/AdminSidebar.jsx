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
} from "lucide-react";

import "../../styles/admin/admin-sidebar.css";

const menuItems = [
    {
        name: "Tổng quan",
        path: "/admin",
        icon: LayoutDashboard,
    },
    {
        name: "Người dùng",
        path: "/admin/users",
        icon: Users,
    },
    {
        name: "Thông báo",
        path: "/admin/notifications",
        icon: Bell,
    },
    {
        name: "Bác sĩ",
        path: "/admin/doctors",
        icon: Stethoscope,
    },
    {
        name: "Chuyên khoa",
        path: "/admin/departments",
        icon: Building2,
    },
    {
        name: "Lịch khám",
        path: "/admin/schedules",
        icon: CalendarDays,
    },
    {
        name: "AppointmentSlot",
        path: "/admin/appointment-slots",
        icon: Clock3,
    },
    {
        name: "Viện phí",
        path: "/admin/payments",
        icon: CreditCard,
    },
    {
        name: "Cài đặt",
        path: "/admin/settings",
        icon: Settings,
    },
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
                    {menuItems.map((item) => {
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