import {
    Search,
    Bell,
    Menu,
    ChevronDown,
} from "lucide-react";

import "../../styles/admin/admin-header.css";

function AdminHeader({ onMenuClick }) {
    return (
        <header className="admin-header bg-white px-4 py-3 d-flex align-items-center justify-content-between border-bottom sticky-top z-3">
            <div className="d-flex align-items-center gap-3 w-50">
                <button
                    className="btn btn-light d-lg-none p-2 border-0"
                    onClick={onMenuClick}
                >
                    <Menu size={24} />
                </button>

                <div className="position-relative w-100 d-none d-md-block">
                    <div className="search-icon-wrapper">
                        <Search size={18} />
                    </div>

                    <input
                        type="text"
                        className="form-control rounded-pill search-bar"
                        placeholder="Tìm kiếm bệnh nhân, bác sĩ..."
                    />
                </div>
            </div>

            <div className="d-flex align-items-center gap-3 gap-md-4">
                <div className="notification-button position-relative">
                    <Bell
                        size={22}
                        className="text-secondary"
                    />

                    <span className="position-absolute top-0 start-100 translate-middle p-1 bg-danger border border-light rounded-circle" />
                </div>

                <div className="admin-user-button d-flex align-items-center gap-2 border-start ps-3 ps-md-4">
                    <img
                        src="https://ui-avatars.com/api/?name=Admin+User&background=0D8ABC&color=fff&rounded=true"
                        alt="Admin"
                        width="36"
                        height="36"
                        className="rounded-circle shadow-sm"
                    />

                    <div className="d-none d-md-block text-start">
                        <div className="fw-semibold fs-6 text-dark">
                            Quản trị hệ thống
                        </div>
                    </div>

                    <ChevronDown
                        size={16}
                        className="text-secondary d-none d-md-block"
                    />
                </div>
            </div>
        </header>
    );
}

export default AdminHeader;