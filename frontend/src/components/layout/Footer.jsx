import { Link } from "react-router-dom";

export default function Footer() {
    return (
        <footer className="bg-dark text-white mt-5">

            <div className="container py-5">

                <div className="row g-4">

                    {/* ==========================================
                        BRAND
                    ========================================== */}
                    <div className="col-lg-5">

                        <div className="d-flex align-items-center gap-2 mb-3">

                            <div
                                className="bg-primary text-white rounded-circle d-flex align-items-center justify-content-center"
                                style={{
                                    width: "44px",
                                    height: "44px",
                                }}
                            >
                                <i className="bi bi-heart-pulse fs-5"></i>
                            </div>

                            <div>
                                <h4 className="fw-bold mb-0">
                                    HealHub
                                </h4>

                                <small className="text-white-50">
                                    Trung tâm y tế
                                </small>
                            </div>

                        </div>

                        <p className="text-white-50 mb-0">
                            Nền tảng hỗ trợ người bệnh tra cứu thông tin
                            chuyên khoa, bác sĩ và đặt lịch khám.
                        </p>

                    </div>

                    {/* ==========================================
                        KHÁM BỆNH
                    ========================================== */}
                    <div className="col-6 col-lg-2">

                        <h6 className="fw-bold mb-3">
                            Khám bệnh
                        </h6>

                        <ul className="list-unstyled mb-0">

                            <li className="mb-2">
                                <Link
                                    to="/departments"
                                    className="text-white-50 text-decoration-none"
                                >
                                    Chuyên khoa
                                </Link>
                            </li>

                            <li className="mb-2">
                                <Link
                                    to="/doctors"
                                    className="text-white-50 text-decoration-none"
                                >
                                    Bác sĩ
                                </Link>
                            </li>

                            <li>
                                <Link
                                    to="/appointments/book"
                                    className="text-white-50 text-decoration-none"
                                >
                                    Đặt lịch
                                </Link>
                            </li>

                        </ul>

                    </div>

                    {/* ==========================================
                        THÔNG TIN
                    ========================================== */}
                    <div className="col-6 col-lg-2">

                        <h6 className="fw-bold mb-3">
                            Thông tin
                        </h6>

                        <ul className="list-unstyled mb-0">

                            <li className="mb-2">
                                <Link
                                    to="/news"
                                    className="text-white-50 text-decoration-none"
                                >
                                    Tin tức
                                </Link>
                            </li>

                            <li>
                                <Link
                                    to="/health-articles"
                                    className="text-white-50 text-decoration-none"
                                >
                                    Bài viết sức khỏe
                                </Link>
                            </li>

                        </ul>

                    </div>

                    {/* ==========================================
                        CONTACT
                    ========================================== */}
                    <div className="col-lg-3">

                        <h6 className="fw-bold mb-3">
                            Liên hệ
                        </h6>

                        <p className="text-white-50 mb-2">
                            <i className="bi bi-geo-alt me-2"></i>
                            TP. Hồ Chí Minh
                        </p>

                        <p className="text-white-50 mb-2">
                            <i className="bi bi-telephone me-2"></i>
                            Hotline: 1900 0000
                        </p>

                        <p className="text-white-50 mb-0">
                            <i className="bi bi-envelope me-2"></i>
                            support@healhub.vn
                        </p>

                    </div>

                </div>

                <hr className="border-secondary my-4" />

                <div className="text-center text-white-50 small">
                    © 2026 HealHub - Trung tâm y tế
                </div>

            </div>

        </footer>
    );
}