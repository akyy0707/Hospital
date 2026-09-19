import { Link } from "react-router-dom";

function Dashboard() {
    return (
        <>

            {/* Services */}
            <section className="container py-5">

                <div className="text-center mb-5">

                    <p className="text-primary fw-semibold">
                        DỊCH VỤ Y TẾ
                    </p>

                    <h2 className="fw-bold">
                        Bạn cần khám chữa bệnh?
                    </h2>

                </div>


                <div className="row g-4">

                    <ServiceCard
                        icon="bi-calendar-check"
                        title="Đặt lịch khám"
                        description="Đặt lịch khám trực tuyến nhanh chóng và thuận tiện."
                        link="/appointments"
                    />

                    <ServiceCard
                        icon="bi-person-badge"
                        title="Tìm bác sĩ"
                        description="Tra cứu thông tin bác sĩ và chuyên môn."
                        link="/doctors"
                    />

                    <ServiceCard
                        icon="bi-hospital"
                        title="Chuyên khoa"
                        description="Tìm hiểu các chuyên khoa của bệnh viện."
                        link="/departments"
                    />

                    <ServiceCard
                        icon="bi-clock-history"
                        title="Lịch làm việc"
                        description="Xem lịch làm việc của các bác sĩ."
                        link="/schedules"
                    />

                </div>

            </section>


            {/* Statistics */}
            <section className="bg-primary text-white">

                <div className="container py-5">

                    <div className="text-center mb-5">

                        <p className="fw-semibold">
                            BỆNH VIỆN ĐẠI HỌC Y DƯỢC
                        </p>

                        <h2 className="fw-bold">
                            Chăm sóc sức khỏe toàn diện
                        </h2>

                    </div>


                    <div className="row text-center">

                        <Statistic
                            number="2.7M+"
                            title="Lượt khám bệnh"
                        />

                        <Statistic
                            number="120K+"
                            title="Lượt điều trị"
                        />

                        <Statistic
                            number="44K+"
                            title="Ca phẫu thuật"
                        />

                        <Statistic
                            number="40+"
                            title="Chuyên khoa"
                        />

                    </div>

                </div>

            </section>


            {/* About */}
            <section className="container py-5">

                <div className="row align-items-center g-5">

                    <div className="col-lg-6">

                        <img
                            src="https://bvdaihoc.com.vn/_next/image?q=80&url=%2Fimages%2Fwelcome%2Fwelcome-medical.jpg&w=1600"
                            alt="Medical"
                            className="img-fluid rounded-4 shadow"
                        />

                    </div>


                    <div className="col-lg-6">

                        <p className="text-primary fw-semibold">
                            VỀ BỆNH VIỆN
                        </p>

                        <h2 className="fw-bold mb-4">
                            Tiên phong trong chăm sóc sức khỏe
                        </h2>

                        <p className="text-secondary fs-5">
                            Bệnh viện hướng đến việc cung cấp dịch vụ
                            chăm sóc sức khỏe chất lượng cao, kết hợp
                            giữa điều trị, nghiên cứu và đào tạo.
                        </p>

                        <p className="text-secondary">
                            Đội ngũ bác sĩ và nhân viên y tế luôn nỗ lực
                            mang đến trải nghiệm khám chữa bệnh an toàn,
                            hiệu quả và thuận tiện cho người bệnh.
                        </p>

                        <Link
                            to="/departments"
                            className="btn btn-primary px-4"
                        >
                            Tìm hiểu thêm
                            <i className="bi bi-arrow-right ms-2"></i>
                        </Link>

                    </div>

                </div>

            </section>


            {/* Departments */}
            <section className="bg-light">

                <div className="container py-5">

                    <div className="d-flex justify-content-between align-items-center mb-4">

                        <div>

                            <p className="text-primary fw-semibold mb-1">
                                CHUYÊN MÔN
                            </p>

                            <h2 className="fw-bold">
                                Chuyên khoa
                            </h2>

                        </div>

                        <Link
                            to="/departments"
                            className="btn btn-outline-primary"
                        >
                            Xem tất cả
                        </Link>

                    </div>


                    <div className="row g-3">

                        <Department name="Khoa Cấp cứu" />
                        <Department name="Khoa Tim mạch" />
                        <Department name="Khoa Thần kinh" />
                        <Department name="Khoa Mắt" />
                        <Department name="Khoa Tai Mũi Họng" />
                        <Department name="Khoa Da liễu" />
                        <Department name="Khoa Phụ sản" />
                        <Department name="Khoa Ngoại" />

                    </div>

                </div>

            </section>


            {/* News */}
            <section className="container py-5">

                <div className="d-flex justify-content-between align-items-center mb-4">

                    <div>

                        <p className="text-primary fw-semibold mb-1">
                            CẬP NHẬT
                        </p>

                        <h2 className="fw-bold">
                            Tin tức & Sự kiện
                        </h2>

                    </div>

                    <button className="btn btn-outline-primary">
                        Xem tất cả
                    </button>

                </div>


                <div className="row g-4">

                    <NewsCard
                        image="https://bvdaihoc.com.vn/_next/image?q=80&url=%2Fimages%2Fwelcome%2Fwelcome-medical.jpg&w=1200"
                        title="Thông tin hoạt động bệnh viện"
                    />

                    <NewsCard
                        image="https://bvdaihoc.com.vn/_next/image?q=80&url=%2Fimages%2Fwelcome%2Fwelcome-patient.jpg&w=1200"
                        title="Thông tin chăm sóc sức khỏe"
                    />

                    <NewsCard
                        image="https://bvdaihoc.com.vn/_next/image?q=80&url=%2Fimages%2Fwelcome%2Fwelcome-umcers-1.jpg&w=1200"
                        title="Tin tức mới nhất"
                    />

                </div>

            </section>


            {/* Booking */}
            <section className="container pb-5">

                <div className="bg-primary text-white rounded-4 p-5">

                    <div className="row align-items-center">

                        <div className="col-lg-8">

                            <h2 className="fw-bold">
                                Bạn cần đặt lịch khám?
                            </h2>

                            <p className="mb-lg-0">
                                Chủ động thời gian khám bệnh của bạn.
                            </p>

                        </div>

                        <div className="col-lg-4 text-lg-end">

                            <Link
                                to="/appointments"
                                className="btn btn-light btn-lg px-4"
                            >
                                <i className="bi bi-calendar-check me-2"></i>
                                Đặt lịch ngay
                            </Link>

                        </div>

                    </div>

                </div>

            </section>

        </>
    );
}


/* =====================================================
   SERVICE CARD
===================================================== */

function ServiceCard({
    icon,
    title,
    description,
    link,
}) {
    return (
        <div className="col-12 col-sm-6 col-lg-3">

            <Link
                to={link}
                className="text-decoration-none text-dark"
            >

                <div className="card border-0 shadow-sm h-100">

                    <div className="card-body p-4">

                        <div
                            className="bg-primary bg-opacity-10 rounded-circle
                         d-flex align-items-center justify-content-center mb-4"
                            style={{
                                width: "60px",
                                height: "60px",
                            }}
                        >

                            <i
                                className={`bi ${icon} text-primary fs-3`}
                            ></i>

                        </div>

                        <h5 className="fw-bold">
                            {title}
                        </h5>

                        <p className="text-secondary">
                            {description}
                        </p>

                        <span className="text-primary fw-semibold">
                            Xem thêm
                            <i className="bi bi-arrow-right ms-2"></i>
                        </span>

                    </div>

                </div>

            </Link>

        </div>
    );
}


/* =====================================================
   STATISTIC
===================================================== */

function Statistic({ number, title }) {
    return (
        <div className="col-6 col-lg-3 mb-4 mb-lg-0">

            <h2 className="display-5 fw-bold">
                {number}
            </h2>

            <p className="mb-0">
                {title}
            </p>

        </div>
    );
}


/* =====================================================
   DEPARTMENT
===================================================== */

function Department({ name }) {
    return (
        <div className="col-12 col-sm-6 col-lg-3">

            <Link
                to="/departments"
                className="text-decoration-none"
            >

                <div className="card border-0 shadow-sm h-100">

                    <div className="card-body p-4">

                        <i
                            className="bi bi-heart-pulse
                         text-primary fs-2"
                        ></i>

                        <h6 className="fw-bold text-dark mt-3">
                            {name}
                        </h6>

                        <span className="text-primary small">
                            Xem chi tiết
                            <i className="bi bi-arrow-right ms-2"></i>
                        </span>

                    </div>

                </div>

            </Link>

        </div>
    );
}


/* =====================================================
   NEWS CARD
===================================================== */

function NewsCard({ image, title }) {
    return (
        <div className="col-12 col-md-4">

            <div className="card border-0 shadow-sm h-100">

                <img
                    src={image}
                    alt={title}
                    className="card-img-top"
                    style={{
                        height: "220px",
                        objectFit: "cover",
                    }}
                />

                <div className="card-body p-4">

                    <small className="text-primary fw-semibold">
                        TIN TỨC
                    </small>

                    <h5 className="fw-bold mt-2">
                        {title}
                    </h5>

                    <p className="text-secondary small mb-0">
                        <i className="bi bi-calendar3 me-2"></i>
                        14/09/2026
                    </p>

                </div>

            </div>

        </div>
    );
}

export default Dashboard;