import React, { useState, useEffect } from 'react';
import { 
    LayoutDashboard, 
    Users, 
    Stethoscope, 
    CalendarDays, 
    CreditCard, 
    Settings, 
    Search, 
    Bell, 
    Menu, 
    X,
    Activity,
    Bed,
    HeartPulse,
    UserCircle,
    ChevronDown
} from 'lucide-react';

const injectStyles = () => {
    const style = document.createElement('style');
    style.innerHTML = `
        @import url('https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css');
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap');

        body {
            font-family: 'Inter', sans-serif;
            background-color: #f8f9fa;
            overflow-x: hidden;
        }
        
        /* Modern UI Utilities */
        .modern-shadow {
            box-shadow: 0 4px 20px rgba(0,0,0,0.04) !important;
        }
        .rounded-4 {
            border-radius: 1rem !important;
        }
        .rounded-5 {
            border-radius: 1.5rem !important;
        }
        
        /* Sidebar Styling */
        .sidebar-bg {
            background-color: #1e293b; /* Modern Dark Navy */
        }
        .sidebar-wrapper {
            transition: all 0.3s ease-in-out;
            z-index: 1040;
            background-color: #1e293b;
        }
        .nav-link-custom {
            color: rgba(255, 255, 255, 0.7);
            border-radius: 0.5rem;
            margin-bottom: 0.5rem;
            padding: 0.75rem 1rem;
            display: flex;
            align-items: center;
            gap: 12px;
            font-weight: 500;
            text-decoration: none;
            transition: all 0.2s;
        }
        .nav-link-custom:hover, .nav-link-custom.active {
            color: #ffffff;
            background-color: rgba(255, 255, 255, 0.1);
        }
        
        /* Responsive Layout */
        @media (max-width: 991.98px) {
            .sidebar-wrapper {
                position: fixed;
                top: 0;
                left: -280px;
                height: 100vh;
                width: 280px;
                box-shadow: 4px 0 20px rgba(0,0,0,0.1);
            }
            .sidebar-wrapper.show {
                left: 0;
            }
            .sidebar-overlay {
                display: none;
                position: fixed;
                top: 0;
                left: 0;
                right: 0;
                bottom: 0;
                background-color: rgba(0,0,0,0.5);
                z-index: 1030;
            }
            .sidebar-overlay.show {
                display: block;
            }
        }
        @media (min-width: 992px) {
            .sidebar-wrapper {
                position: fixed;
                top: 0;
                left: 0;
                height: 100vh;
                width: 260px;
            }
            .main-content {
margin-left: 260px;
                min-height: 100vh;
            }
        }

        /* Custom Table */
        .table-custom th {
            font-weight: 600;
            color: #6c757d;
            text-transform: uppercase;
            font-size: 0.75rem;
            letter-spacing: 0.5px;
            border-bottom: 2px solid #e9ecef;
            padding-top: 1rem;
            padding-bottom: 1rem;
        }
        .table-custom td {
            padding-top: 1rem;
            padding-bottom: 1rem;
            vertical-align: middle;
            color: #495057;
            font-weight: 500;
        }
        
        /* Icon Containers for Cards */
        .icon-box {
            width: 48px;
            height: 48px;
            display: flex;
            align-items: center;
            justify-content: center;
            border-radius: 0.75rem;
        }
        .search-bar {
            background-color: #f1f3f5;
            border: none;
            padding-left: 2.5rem;
        }
        .search-bar:focus {
            box-shadow: none;
            background-color: #e9ecef;
        }
        .search-icon-wrapper {
            position: absolute;
            left: 12px;
            top: 50%;
            transform: translateY(-50%);
            color: #adb5bd;
        }
    `;
    document.head.appendChild(style);
    return () => document.head.removeChild(style);
};

export default function App() {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [activeMenu, setActiveMenu] = useState('Tổng quan');

    useEffect(() => {
        const cleanup = injectStyles();
        return cleanup;
    }, []);

    const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

    const menuItems = [
        { name: 'Tổng quan', icon: <LayoutDashboard size={20} /> },
        { name: 'Bệnh nhân', icon: <Users size={20} /> },
        { name: 'Bác sĩ', icon: <Stethoscope size={20} /> },
        { name: 'Lịch khám', icon: <CalendarDays size={20} /> },
        { name: 'Viện phí', icon: <CreditCard size={20} /> },
        { name: 'Cài đặt', icon: <Settings size={20} /> },
    ];

    const statsData = [
        { title: 'Tổng bệnh nhân', value: '1,284', desc: '+12% so với tháng trước', icon: <Activity size={24} color="#0d6efd" />, bg: 'bg-primary', lightBg: 'bg-primary bg-opacity-10' },
        { title: 'Bác sĩ đang trực', value: '45', desc: 'Trên tổng số 120', icon: <Stethoscope size={24} color="#198754" />, bg: 'bg-success', lightBg: 'bg-success bg-opacity-10' },
        { title: 'Số giường trống', value: '112', desc: 'Tỷ lệ lấp đầy 78%', icon: <Bed size={24} color="#0dcaf0" />, bg: 'bg-info', lightBg: 'bg-info bg-opacity-10' },
{ title: 'Ca phẫu thuật', value: '18', desc: 'Hôm nay: 28/09/2026', icon: <HeartPulse size={24} color="#dc3545" />, bg: 'bg-danger', lightBg: 'bg-danger bg-opacity-10' },
    ];

    const patientData = [
        { id: 'BN-09281', name: 'Nguyễn Văn Tâm', dept: 'Khoa Nội Tim Mạch', date: '28/09/2026', status: 'Đang điều trị', statusClass: 'bg-primary' },
        { id: 'BN-09282', name: 'Trần Thị Mai', dept: 'Khoa Ngoại Thần Kinh', date: '27/09/2026', status: 'Chờ phẫu thuật', statusClass: 'bg-warning text-dark' },
        { id: 'BN-09283', name: 'Lê Hoàng Phong', dept: 'Khoa Cấp Cứu', date: '28/09/2026', status: 'Nguy kịch', statusClass: 'bg-danger' },
        { id: 'BN-09284', name: 'Phạm Thu Thủy', dept: 'Khoa Nhi', date: '25/09/2026', status: 'Sắp xuất viện', statusClass: 'bg-info text-dark' },
        { id: 'BN-09285', name: 'Đặng Thái Sơn', dept: 'Khoa Chấn Thương', date: '20/09/2026', status: 'Đã xuất viện', statusClass: 'bg-success' },
    ];

    return (
        <div className="container-fluid p-0">
            {/* Mobile Overlay */}
            <div 
                className={`sidebar-overlay ${isSidebarOpen ? 'show' : ''}`} 
                onClick={() => setIsSidebarOpen(false)}
            ></div>

            {/* Sidebar */}
            <div className={`sidebar-wrapper d-flex flex-column p-3 text-white ${isSidebarOpen ? 'show' : ''}`}>
                <div className="d-flex align-items-center justify-content-between mb-4 mt-2 px-2">
                    <div className="d-flex align-items-center gap-2">
                        <div className="bg-primary rounded p-2 d-flex align-items-center justify-content-center">
                            <Activity size={24} color="white" />
                        </div>
                        <h4 className="mb-0 fw-bold fs-5 tracking-tight">MediCare<span className="text-primary">.</span></h4>
                    </div>
                    <button className="btn btn-link text-white d-lg-none p-0" onClick={toggleSidebar}>
                        <X size={24} />
                    </button>
                </div>
                
                <hr className="border-secondary opacity-25 mt-0 mb-4" />

                <ul className="nav nav-pills flex-column mb-auto">
                    {menuItems.map((item, index) => (
                        <li className="nav-item" key={index}>
                            <a 
                                href="#" 
                                className={`nav-link-custom ${activeMenu === item.name ? 'active' : ''}`}
                                onClick={(e) => { e.preventDefault(); setActiveMenu(item.name); setIsSidebarOpen(false); }}
                            >
                                {item.icon}
                                {item.name}
                            </a>
                        </li>
                    ))}
                </ul>
<div className="mt-auto pt-4">
                    <div className="p-3 bg-white bg-opacity-10 rounded-4 text-center">
                        <p className="fs-6 mb-2">Cần hỗ trợ kỹ thuật?</p>
                        <button className="btn btn-primary btn-sm w-100 rounded-pill fw-medium">Liên hệ IT</button>
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="main-content d-flex flex-column">
                
                {/* Top Header */}
                <header className="bg-white px-4 py-3 d-flex align-items-center justify-content-between border-bottom sticky-top z-3">
                    <div className="d-flex align-items-center gap-3 w-50">
                        <button className="btn btn-light d-lg-none p-2 border-0" onClick={toggleSidebar}>
                            <Menu size={24} />
                        </button>
                        
                        <div className="position-relative w-100 max-w-md d-none d-md-block">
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
                        <div className="position-relative cursor-pointer">
                            <Bell size={22} className="text-secondary" />
                            <span className="position-absolute top-0 start-100 translate-middle p-1 bg-danger border border-light rounded-circle">
                                <span className="visually-hidden">New alerts</span>
                            </span>
                        </div>
                        
                        <div className="d-flex align-items-center gap-2 cursor-pointer border-start ps-3 ps-md-4">
                            <img 
                                src="https://ui-avatars.com/api/?name=Admin+User&background=0D8ABC&color=fff&rounded=true" 
                                alt="Admin" 
                                width="36" 
                                height="36" 
                                className="rounded-circle shadow-sm"
                            />
                            <div className="d-none d-md-block text-start leading-tight">
                                <div className="fw-semibold fs-6 text-dark" style={{lineHeight: '1.2'}}>BS. Tuấn Anh</div>
<small className="text-muted" style={{fontSize: '0.75rem'}}>Quản trị hệ thống</small>
                            </div>
                            <ChevronDown size={16} className="text-secondary d-none d-md-block ms-1" />
                        </div>
                    </div>
                </header>

                {/* Dashboard Content */}
                <main className="flex-grow-1 p-4 p-md-5">
                    
                    <div className="d-flex justify-content-between align-items-end mb-4">
                        <div>
                            <h2 className="fw-bold mb-1 fs-3">Tổng quan bệnh viện</h2>
                            <p className="text-muted mb-0">Theo dõi các chỉ số hoạt động trong ngày hôm nay.</p>
                        </div>
                        <button className="btn btn-primary d-none d-md-flex align-items-center gap-2 rounded-pill px-4 shadow-sm">
                            <CalendarDays size={18} />
                            <span>Lập báo cáo</span>
                        </button>
                    </div>

                    {/* Stats Row */}
                    <div className="row g-4 mb-5">
                        {statsData.map((stat, index) => (
                            <div className="col-12 col-sm-6 col-xl-3" key={index}>
                                <div className="card border-0 modern-shadow rounded-4 h-100">
                                    <div className="card-body p-4 d-flex flex-column">
                                        <div className="d-flex justify-content-between align-items-start mb-3">
                                            <div className={`icon-box ${stat.lightBg}`}>
                                                {stat.icon}
                                            </div>
                                        </div>
                                        <div>
                                            <h3 className="fw-bold fs-2 mb-1 text-dark">{stat.value}</h3>
                                            <p className="text-muted fw-medium mb-1 fs-6">{stat.title}</p>
                                            <small className="text-secondary">{stat.desc}</small>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Patient List Table */}
                    <div className="card border-0 modern-shadow rounded-4">
                        <div className="card-header bg-white border-0 py-4 px-4 d-flex justify-content-between align-items-center rounded-top-4">
                            <h5 className="mb-0 fw-bold fs-5">Bệnh nhân mới tiếp nhận</h5>
                            <button className="btn btn-light btn-sm text-primary fw-medium rounded-pill px-3">Xem tất cả</button>
                        </div>
                        <div className="card-body p-0">
                            <div className="table-responsive">
                                <table className="table table-hover table-custom mb-0 align-middle">
                                    <thead className="bg-light">
                                        <tr>
                                            <th className="ps-4">Mã BN</th>
                                            <th>Họ và Tên</th>
                                            <th>Khoa/Phòng</th>
                                            <th>Ngày nhập viện</th>
                                            <th>Trạng thái</th>
                                            <th className="pe-4 text-end">Thao tác</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {patientData.map((patient, index) => (
                                            <tr key={index}>
                                                <td className="ps-4"><span className="text-primary fw-semibold">{patient.id}</span></td>
                                                <td>
                                                    <div className="d-flex align-items-center gap-2">
                                                        <div className="bg-secondary bg-opacity-10 rounded-circle p-1 d-none d-sm-block">
                                                            <UserCircle size={24} className="text-secondary" />
                                                        </div>
                                                        {patient.name}
                                                    </div>
                                                </td>
                                                <td>{patient.dept}</td>
                                                <td>{patient.date}</td>
                                                <td>
                                                    <span className={`badge rounded-pill fw-medium ${patient.statusClass} px-3 py-2`}>
                                                        {patient.status}
                                                    </span>
                                                </td>
                                                <td className="pe-4 text-end">
                                                    <button className="btn btn-sm btn-outline-secondary rounded-pill">Chi tiết</button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>

                </main>
            </div>
        </div>
    );
}