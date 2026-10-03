import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { forgotPassword } from "../../services/authService";
import "../../styles/Auth.css";

function ForgotPassword() {
    const navigate = useNavigate();

    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    function handleChange(e) {
        setEmail(e.target.value);

        if (error) {
            setError("");
        }
    }

    async function handleSubmit(e) {
        e.preventDefault();
        setError("");

        if (!email.trim()) {
            setError("Vui lòng nhập email.");
            return;
        }

        try {
            setLoading(true);

            const data = await forgotPassword(email.trim());

            /*
             * Backend trả về:
             *
             * {
             *   "message": "...",
             *   "resetToken": "..."
             * }
             */

            if (data?.resetToken) {
                navigate(
                    `/reset-password?token=${encodeURIComponent(
                        data.resetToken
                    )}`
                );

                return;
            }

            setError(
                "Email không tồn tại hoặc không thể thực hiện yêu cầu."
            );
        } catch (err) {
            setError(
                err.message ||
                "Không thể thực hiện yêu cầu. Vui lòng thử lại."
            );
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="auth-page">

            {/* Background */}

            <div className="auth-background-shape shape-one"></div>
            <div className="auth-background-shape shape-two"></div>


            <div className="auth-container">

                {/* =================================================
                    LEFT SIDE
                ================================================= */}

                <div className="auth-intro">

                    <div className="hospital-logo">

                        <div className="logo-icon">
                            +
                        </div>

                        <div>
                            <strong>
                                HOSPITAL
                            </strong>

                            <span>
                                HealHub
                            </span>
                        </div>

                    </div>


                    <div className="intro-content">

                        <span className="intro-badge">
                            KHÔI PHỤC TÀI KHOẢN
                        </span>

                        <h1>
                            Lấy lại quyền
                            <br />
                            <span>truy cập dễ dàng.</span>
                        </h1>

                        <p>
                            Đừng lo lắng nếu bạn quên mật khẩu.
                            Chúng tôi sẽ giúp bạn khôi phục tài khoản
                            và tiếp tục sử dụng hệ thống.
                        </p>


                        <div className="intro-features">

                            <div className="intro-feature">

                                <div className="feature-icon">
                                    ✓
                                </div>

                                <div>
                                    <strong>
                                        Xác minh tài khoản
                                    </strong>

                                    <span>
                                        Sử dụng email đã đăng ký để
                                        xác minh tài khoản của bạn.
                                    </span>
                                </div>

                            </div>


                            <div className="intro-feature">

                                <div className="feature-icon">
                                    ✓
                                </div>

                                <div>
                                    <strong>
                                        Tạo mật khẩu mới
                                    </strong>

                                    <span>
                                        Thiết lập mật khẩu mới an toàn
                                        cho tài khoản.
                                    </span>
                                </div>

                            </div>


                            <div className="intro-feature">

                                <div className="feature-icon">
                                    ✓
                                </div>

                                <div>
                                    <strong>
                                        Bảo mật thông tin
                                    </strong>

                                    <span>
                                        Thông tin tài khoản luôn được
                                        bảo vệ an toàn.
                                    </span>
                                </div>

                            </div>

                        </div>

                    </div>


                    <div className="auth-intro-footer">
                        © 2026 Hospital Management System
                    </div>

                </div>


                {/* =================================================
                    RIGHT SIDE
                ================================================= */}

                <div className="auth-card">

                    {/* Mobile logo */}

                    <div className="mobile-logo">

                        <div className="logo-icon">
                            +
                        </div>

                        <div>
                            <strong>
                                HOSPITAL
                            </strong>

                            <span>
                                HealHub
                            </span>
                        </div>

                    </div>


                    {/* Header */}

                    <div className="auth-header">
                        <h1>
                            Quên mật khẩu?
                        </h1>

                        <p>
                            Nhập email để khôi phục tài khoản
                        </p>

                    </div>


                    {/* Error */}

                    <div className="auth-message">

                        {error && (
                            <div className="auth-error">

                                <span className="message-icon">
                                    !
                                </span>

                                <span>
                                    {error}
                                </span>

                            </div>
                        )}

                    </div>


                    {/* Form */}

                    <form
                        className="auth-form"
                        onSubmit={handleSubmit}
                    >

                        <div className="form-group">

                            <label htmlFor="email">
                                Email
                            </label>

                            <div className="input-wrapper">

                                <span className="input-icon">
                                    ✉
                                </span>

                                <input
                                    id="email"
                                    type="email"
                                    value={email}
                                    onChange={handleChange}
                                    placeholder="example@gmail.com"
                                    autoComplete="email"
                                    disabled={loading}
                                />

                            </div>

                        </div>


                        <button
                            type="submit"
                            className="auth-button"
                            disabled={loading}
                        >

                            {loading ? (
                                <>
                                    <span className="spinner"></span>

                                    Đang xử lý...
                                </>
                            ) : (
                                <>
                                    Gửi yêu cầu

                                    <span className="button-arrow">
                                        →
                                    </span>
                                </>
                            )}

                        </button>

                    </form>


                    {/* Divider */}

                    <div className="auth-divider">
                        <span>hoặc</span>
                    </div>


                    {/* Footer */}

                    <div className="auth-footer">

                        <Link to="/login">
                            ← Quay lại đăng nhập
                        </Link>

                    </div>

                </div>

            </div>

        </div>
    );
}

export default ForgotPassword;
