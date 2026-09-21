export default function Footer() {
    return (
        <footer className="bg-dark text-white mt-5">

            <div className="container py-5">

                <div className="row g-4">

                    {/* Logo + giới thiệu */}
                    <div className="col-lg-4">

                        <h4 className="fw-bold mb-3">
                            Bệnh viện Đại học Y Dược
                        </h4>

                        <p className="text-white-50">
                            Hệ thống quản lý bệnh viện cung cấp các
                            dịch vụ quản lý bệnh nhân, bác sĩ,
                            chuyên khoa và lịch khám.
                        </p>

                        <div className="d-flex gap-3">

                            <button className="btn btn-outline-light rounded-circle">
                                <i className="bi bi-facebook"></i>
                            </button>

                            <button className="btn btn-outline-light rounded-circle">
                                <i className="bi bi-youtube"></i>
                            </button>

                            <button className="btn btn-outline-light rounded-circle">
                                <i className="bi bi-envelope"></i>
                            </button>

                        </div>

                    </div>


                    {/* Liên kết */}
                    <div className="col-6 col-lg-2">

                        <h6 className="fw-bold mb-3">
                            Liên kết
                        </h6>

                        <ul className="list-unstyled">

                            <li className="mb-2">
                                <a
                                    href="/dashboard"
                                    className="text-white-50 text-decoration-none"
                                >
                                    Trang chủ
                                </a>
                            </li>

                            <li className="mb-2">
                                <a
                                    href="/departments"
                                    className="text-white-50 text-decoration-none"
                                >
                                    Chuyên khoa
                                </a>
                            </li>

                            <li className="mb-2">
                                <a
                                    href="/doctors"
                                    className="text-white-50 text-decoration-none"
                                >
                                    Bác sĩ
                                </a>
                            </li>

                            <li className="mb-2">
                                <a
                                    href="/appointments"
                                    className="text-white-50 text-decoration-none"
                                >
                                    Lịch hẹn
                                </a>
                            </li>

                        </ul>

                    </div>


                    {/* Hỗ trợ */}
                    <div className="col-6 col-lg-2">

                        <h6 className="fw-bold mb-3">
                            Hỗ trợ
                        </h6>

                        <ul className="list-unstyled">

                            <li className="mb-2">
                                <a
                                    href="#"
                                    className="text-white-50 text-decoration-none"
                                >
                                    Hướng dẫn
                                </a>
                            </li>

                            <li className="mb-2">
                                <a
                                    href="#"
                                    className="text-white-50 text-decoration-none"
                                >
                                    Câu hỏi thường gặp
                                </a>
                            </li>

                            <li className="mb-2">
                                <a
                                    href="#"
                                    className="text-white-50 text-decoration-none"
                                >
                                    Chính sách
                                </a>
                            </li>

                        </ul>

                    </div>


                    {/* Liên hệ */}
                    <div className="col-lg-4">

                        <h6 className="fw-bold mb-3">
                            Thông tin liên hệ
                        </h6>

                        <p className="text-white-50 mb-2">
                            <i className="bi bi-geo-alt me-2"></i>
                            215 Hồng Bàng, TP. Hồ Chí Minh
                        </p>

                        <p className="text-white-50 mb-2">
                            <i className="bi bi-telephone me-2"></i>
                            028 3855 4269
                        </p>

                        <p className="text-white-50 mb-2">
                            <i className="bi bi-envelope me-2"></i>
                            bvdhyd@umc.edu.vn
                        </p>

                        <p className="text-white-50">
                            <i className="bi bi-clock me-2"></i>
                            Thứ 2 - Thứ 6: 07:00 - 17:00
                        </p>

                    </div>

                </div>

            </div>


            {/* Copyright */}
            <div className="border-top border-secondary">

                <div className="container py-3">

                    <div className="d-flex justify-content-between
                          align-items-center flex-wrap gap-2">

                        <small className="text-white-50">
                            © 2026 Hospital Management System
                        </small>

                        <small className="text-white-50">
                            Designed with Bootstrap
                        </small>

                    </div>

                </div>

            </div>

        </footer>
    );
}