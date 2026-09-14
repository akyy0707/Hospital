import DashboardHeader from "../components/DashboardHeader";
export default function Dashboard() {
    const departments = [
        "Khoa Cấp cứu",
        "Khoa Nội Tim mạch",
        "Khoa Ngoại Tiêu hoá",
        "Khoa Thần kinh",
        "Khoa Mắt",
        "Khoa Tai Mũi Họng",
        "Khoa Da liễu",
        "Khoa Phụ sản",
    ];

    return (
        <div className="bg-light">

            <DashboardHeader />

            {/* ================= HERO ================= */}
            <section className="bg-primary text-white">
                <div className="container py-5">

                    <div className="row align-items-center">

                        {/* Nội dung */}
                        <div className="col-lg-7">

                            <p className="text-uppercase fw-semibold mb-3">
                                Bệnh viện Đại học
                            </p>

                            <h1 className="display-4 fw-bold mb-4">
                                Chăm sóc sức khỏe
                                <br />
                                toàn diện
                            </h1>

                            <p className="lead mb-4">
                                Mang đến giải pháp chăm sóc sức khỏe tối ưu
                                bằng sự kết hợp giữa điều trị, nghiên cứu
                                và đào tạo.
                            </p>

                            <div className="d-flex gap-3">

                                <button className="btn btn-light btn-lg px-4">
                                    <i className="bi bi-calendar-check me-2"></i>
                                    Đặt lịch khám
                                </button>

                                <button className="btn btn-outline-light btn-lg px-4">
                                    Tìm bác sĩ
                                </button>

                            </div>

                        </div>

                        {/* Hình */}
                        <div className="col-lg-5 text-center mt-4 mt-lg-0">

                            <img
                                src="https://bvdaihoc.com.vn/_next/image?q=80&url=%2Fimages%2Fwelcome%2Fwelcome-patient.jpg&w=3840"
                                alt="Hospital"
                                className="img-fluid rounded-4 shadow"
                                style={{
                                    maxHeight: "400px",
                                    objectFit: "cover",
                                }}
                            />

                        </div>

                    </div>

                </div>
            </section>


            {/* ================= TÌM KIẾM ================= */}
            <section className="container">

                <div
                    className="card border-0 shadow-lg"
                    style={{
                        marginTop: "-40px",
                        position: "relative",
                        zIndex: 2,
                    }}
                >

                    <div className="card-body p-4">

                        <h4 className="fw-bold mb-3">
                            Bạn đang quan tâm về sức khỏe?
                        </h4>

                        <div className="input-group input-group-lg">

                            <span className="input-group-text bg-white">
                                <i className="bi bi-search"></i>
                            </span>

                            <input
                                type="text"
                                className="form-control"
                                placeholder="Tìm bác sĩ, chuyên khoa, dịch vụ..."
                            />

                            <button className="btn btn-primary px-4">
                                Tìm kiếm
                            </button>

                        </div>

                    </div>

                </div>

            </section>


            {/* ================= CHỨC NĂNG ================= */}
            <section className="container py-5">

                <div className="text-center mb-5">

                    <p className="text-primary fw-semibold mb-2">
                        DỊCH VỤ Y TẾ
                    </p>

                    <h2 className="fw-bold">
                        Bạn cần khám chữa bệnh?
                    </h2>

                </div>


                <div className="row g-4">

                    {/* Chuyên khoa */}
                    <div className="col-md-4">

                        <div className="card h-100 border-0 shadow-sm">

                            <div className="card-body p-4">

                                <div className="bg-primary bg-opacity-10 rounded-circle
                                d-inline-flex align-items-center
                                justify-content-center mb-3"
                                    style={{
                                        width: "60px",
                                        height: "60px",
                                    }}
                                >
                                    <i className="bi bi-hospital fs-3 text-primary"></i>
                                </div>

                                <h4 className="fw-bold">
                                    Chuyên khoa
                                </h4>

                                <p className="text-secondary">
                                    Tìm hiểu thông tin các khoa và đơn vị
                                    chuyên môn của bệnh viện.
                                </p>

                                <button className="btn btn-outline-primary">
                                    Xem chuyên khoa
                                </button>

                            </div>

                        </div>

                    </div>


                    {/* Bác sĩ */}
                    <div className="col-md-4">

                        <div className="card h-100 border-0 shadow-sm">

                            <div className="card-body p-4">

                                <div className="bg-primary bg-opacity-10 rounded-circle
                                d-inline-flex align-items-center
                                justify-content-center mb-3"
                                    style={{
                                        width: "60px",
                                        height: "60px",
                                    }}
                                >
                                    <i className="bi bi-person-badge fs-3 text-primary"></i>
                                </div>

                                <h4 className="fw-bold">
                                    Tìm bác sĩ
                                </h4>

                                <p className="text-secondary">
                                    Tra cứu thông tin bác sĩ và chuyên môn
                                    để lựa chọn người phù hợp.
                                </p>

                                <button className="btn btn-outline-primary">
                                    Tìm bác sĩ
                                </button>

                            </div>

                        </div>

                    </div>


                    {/* Lịch khám */}
                    <div className="col-md-4">

                        <div className="card h-100 border-0 shadow-sm">

                            <div className="card-body p-4">

                                <div className="bg-primary bg-opacity-10 rounded-circle
                                d-inline-flex align-items-center
                                justify-content-center mb-3"
                                    style={{
                                        width: "60px",
                                        height: "60px",
                                    }}
                                >
                                    <i className="bi bi-calendar2-week fs-3 text-primary"></i>
                                </div>

                                <h4 className="fw-bold">
                                    Lịch khám bệnh
                                </h4>

                                <p className="text-secondary">
                                    Xem lịch làm việc của bác sĩ và
                                    đặt lịch khám trực tuyến.
                                </p>

                                <button className="btn btn-outline-primary">
                                    Xem lịch khám
                                </button>

                            </div>

                        </div>

                    </div>

                </div>

            </section>


            {/* ================= THỐNG KÊ ================= */}
            <section className="bg-white py-5">

                <div className="container">

                    <div className="text-center mb-5">

                        <p className="text-primary fw-semibold">
                            HỆ THỐNG BỆNH VIỆN
                        </p>

                        <h2 className="fw-bold">
                            Vì sao chọn bệnh viện?
                        </h2>

                    </div>


                    <div className="row text-center g-4">

                        <div className="col-md-3">

                            <h2 className="fw-bold text-primary">
                                2.7M+
                            </h2>

                            <p className="text-secondary">
                                Lượt khám bệnh / năm
                            </p>

                        </div>


                        <div className="col-md-3">

                            <h2 className="fw-bold text-primary">
                                120K+
                            </h2>

                            <p className="text-secondary">
                                Lượt điều trị nội trú / năm
                            </p>

                        </div>


                        <div className="col-md-3">

                            <h2 className="fw-bold text-primary">
                                44K+
                            </h2>

                            <p className="text-secondary">
                                Phẫu thuật / năm
                            </p>

                        </div>


                        <div className="col-md-3">

                            <h2 className="fw-bold text-primary">
                                40+
                            </h2>

                            <p className="text-secondary">
                                Chuyên khoa
                            </p>

                        </div>

                    </div>

                </div>

            </section>


            {/* ================= CHUYÊN KHOA ================= */}
            <section className="container py-5">

                <div className="d-flex justify-content-between
                        align-items-center mb-4">

                    <div>
                        <p className="text-primary fw-semibold mb-1">
                            CHUYÊN MÔN
                        </p>

                        <h2 className="fw-bold mb-0">
                            Chuyên khoa
                        </h2>
                    </div>

                    <button className="btn btn-outline-primary">
                        Xem tất cả
                    </button>

                </div>


                <div className="row g-3">

                    {departments.map((department) => (

                        <div
                            className="col-12 col-sm-6 col-lg-3"
                            key={department}
                        >

                            <div className="card border-0 shadow-sm h-100">

                                <div className="card-body">

                                    <i className="bi bi-heart-pulse
                              text-primary fs-3">
                                    </i>

                                    <h6 className="fw-bold mt-3">
                                        {department}
                                    </h6>

                                    <a
                                        href="#"
                                        className="text-primary text-decoration-none"
                                    >
                                        Xem chi tiết
                                        <i className="bi bi-arrow-right ms-2"></i>
                                    </a>

                                </div>

                            </div>

                        </div>

                    ))}

                </div>

            </section>


            {/* ================= FOOTER ================= */}
            <footer className="bg-dark text-white">

                <div className="container py-5">

                    <div className="row g-4">

                        <div className="col-lg-5">

                            <h4 className="fw-bold">
                                Bệnh viện Đại học
                            </h4>

                            <p className="text-white-50">
                                Hệ thống quản lý bệnh viện
                                và chăm sóc sức khỏe.
                            </p>

                        </div>


                        <div className="col-md-3">

                            <h6 className="fw-bold">
                                Liên kết
                            </h6>

                            <p className="text-white-50 mb-2">
                                Chuyên khoa
                            </p>

                            <p className="text-white-50 mb-2">
                                Bác sĩ
                            </p>

                            <p className="text-white-50 mb-2">
                                Lịch khám
                            </p>

                        </div>


                        <div className="col-md-4">

                            <h6 className="fw-bold">
                                Liên hệ
                            </h6>

                            <p className="text-white-50 mb-2">
                                <i className="bi bi-geo-alt me-2"></i>
                                215 Hồng Bàng, TP. Hồ Chí Minh
                            </p>

                            <p className="text-white-50 mb-2">
                                <i className="bi bi-telephone me-2"></i>
                                028 3855 4269
                            </p>

                            <p className="text-white-50">
                                <i className="bi bi-envelope me-2"></i>
                                bvdhyd@umc.edu.vn
                            </p>

                        </div>

                    </div>

                </div>

                <div className="border-top border-secondary">

                    <div className="container py-3">

                        <small className="text-white-50">
                            © 2026 Hospital Management System
                        </small>

                    </div>

                </div>

            </footer>

        </div>
    );
}