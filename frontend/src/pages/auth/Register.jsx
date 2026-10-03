import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { registerUser } from "../../services/authService";
import "../../styles/Auth.css";

function Register() {
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        username: "",
        email: "",
        password: "",
        confirmPassword: "",
        fullName: "",
        phone: "",
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] =
        useState(false);

    function handleChange(e) {
        const { name, value } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));

        if (error) {
            setError("");
        }
    }

    async function handleSubmit(e) {
        e.preventDefault();

        setError("");
        setSuccess("");

        // =========================
        // VALIDATION
        // =========================

        if (
            !formData.username ||
            !formData.email ||
            !formData.password ||
            !formData.fullName
        ) {
            setError(
                "Vui lòng nhập đầy đủ các trường bắt buộc."
            );
            return;
        }

        if (formData.password !== formData.confirmPassword) {
            setError("Mật khẩu xác nhận không khớp.");
            return;
        }

        if (formData.password.length < 6) {
            setError(
                "Mật khẩu phải có ít nhất 6 ký tự."
            );
            return;
        }

        try {
            setLoading(true);

            const data = await registerUser({
                username: formData.username,
                email: formData.email,
                password: formData.password,
                fullName: formData.fullName,
                phone: formData.phone || null,
            });

            // =========================
            // BACKEND TRẢ TOKEN
            // =========================

            if (data?.token) {
                localStorage.setItem(
                    "token",
                    data.token
                );

                localStorage.setItem(
                    "user",
                    JSON.stringify({
                        userId: data.userId,
                        username: data.username,
                        email: data.email,
                        fullName: data.fullName,
                        role: data.role,
                    })
                );
                window.dispatchEvent(new Event("auth-changed"));

                setSuccess(
                    "Đăng ký thành công! Đang chuyển đến trang chủ..."
                );

                setTimeout(() => {
                    navigate("/dashboard");
                }, 800);
            }

            // =========================
            // BACKEND KHÔNG TRẢ TOKEN
            // =========================

            else {
                setSuccess(
                    "Đăng ký thành công! Vui lòng đăng nhập."
                );

                setTimeout(() => {
                    navigate("/login");
                }, 800);
            }
        } catch (err) {
            setError(
                err.message ||
                "Đăng ký thất bại. Vui lòng thử lại."
            );
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="auth-page">

            {/* Background decorations */}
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
                            <strong>HOSPITAL</strong>

                            <span>
                                HealHub
                            </span>
                        </div>
                    </div>

                    <div className="intro-content">

                        <span className="intro-badge">
                            THAM GIA HỆ THỐNG
                        </span>

                        <h1>
                            Bắt đầu hành trình
                            <br />
                            <span>chăm sóc sức khỏe.</span>
                        </h1>

                        <p>
                            Tạo tài khoản bệnh nhân để quản lý
                            lịch khám, hồ sơ y tế và theo dõi
                            thông tin sức khỏe của bạn dễ dàng hơn.
                        </p>

                        <div className="intro-features">

                            <div className="intro-feature">

                                <div className="feature-icon">
                                    ✓
                                </div>

                                <div>
                                    <strong>
                                        Đặt lịch khám dễ dàng
                                    </strong>

                                    <span>
                                        Tìm kiếm bác sĩ và đặt lịch
                                        khám nhanh chóng.
                                    </span>
                                </div>

                            </div>

                            <div className="intro-feature">

                                <div className="feature-icon">
                                    ✓
                                </div>

                                <div>
                                    <strong>
                                        Quản lý hồ sơ y tế
                                    </strong>

                                    <span>
                                        Theo dõi thông tin khám bệnh
                                        và kết quả điều trị.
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
                                        Dữ liệu cá nhân được bảo vệ
                                        an toàn.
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

                <div className="auth-card register-card">

                    {/* Mobile logo */}

                    <div className="mobile-logo">

                        <div className="logo-icon">
                            +
                        </div>

                        <div>
                            <strong>HOSPITAL</strong>

                            <span>
                                HealHub
                            </span>
                        </div>

                    </div>


                    {/* Header */}

                    <div className="auth-header">
                        <h1>
                            Tạo tài khoản
                        </h1>

                        <p>
                            Đăng ký tài khoản bệnh nhân mới
                        </p>

                    </div>


                    {/* Message */}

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

                        {success && (
                            <div className="auth-success">

                                <span className="message-icon success-icon">
                                    ✓
                                </span>

                                <span>
                                    {success}
                                </span>

                            </div>
                        )}

                    </div>


                    {/* =================================================
                        REGISTER FORM
                    ================================================= */}

                    <form
                        className="auth-form"
                        onSubmit={handleSubmit}
                    >

                        {/* Họ và tên */}

                        <div className="form-group">

                            <label htmlFor="fullName">
                                Họ và tên *
                            </label>

                            <div className="input-wrapper">

                                <span className="input-icon">
                                    ◉
                                </span>

                                <input
                                    id="fullName"
                                    type="text"
                                    name="fullName"
                                    value={formData.fullName}
                                    onChange={handleChange}
                                    placeholder="Nguyễn Văn A"
                                    autoComplete="name"
                                    disabled={loading}
                                />

                            </div>

                        </div>


                        {/* Username */}

                        <div className="form-group">

                            <label htmlFor="username">
                                Username *
                            </label>

                            <div className="input-wrapper">

                                <span className="input-icon">
                                    @
                                </span>

                                <input
                                    id="username"
                                    type="text"
                                    name="username"
                                    value={formData.username}
                                    onChange={handleChange}
                                    placeholder="nguyenvana"
                                    autoComplete="username"
                                    disabled={loading}
                                />

                            </div>

                        </div>


                        {/* Email */}

                        <div className="form-group">

                            <label htmlFor="email">
                                Email *
                            </label>

                            <div className="input-wrapper">

                                <span className="input-icon">
                                    ✉
                                </span>

                                <input
                                    id="email"
                                    type="email"
                                    name="email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    placeholder="example@gmail.com"
                                    autoComplete="email"
                                    disabled={loading}
                                />

                            </div>

                        </div>


                        {/* Phone */}

                        <div className="form-group">

                            <label htmlFor="phone">
                                Số điện thoại
                            </label>

                            <div className="input-wrapper">

                                <span className="input-icon">
                                    ☎
                                </span>

                                <input
                                    id="phone"
                                    type="tel"
                                    name="phone"
                                    value={formData.phone}
                                    onChange={handleChange}
                                    placeholder="0123456789"
                                    autoComplete="tel"
                                    disabled={loading}
                                />

                            </div>

                        </div>


                        {/* Password */}

                        <div className="form-group">

                            <label htmlFor="password">
                                Mật khẩu *
                            </label>

                            <div className="input-wrapper">

                                <span className="input-icon">
                                    •••
                                </span>

                                <input
                                    id="password"
                                    type={
                                        showPassword
                                            ? "text"
                                            : "password"
                                    }
                                    name="password"
                                    value={formData.password}
                                    onChange={handleChange}
                                    placeholder="Tối thiểu 6 ký tự"
                                    autoComplete="new-password"
                                    disabled={loading}
                                />

                                <button
                                    type="button"
                                    className="password-toggle"
                                    onClick={() =>
                                        setShowPassword(
                                            (prev) => !prev
                                        )
                                    }
                                    tabIndex="-1"
                                >
                                    {showPassword
                                        ? "Ẩn"
                                        : "Hiện"}
                                </button>

                            </div>

                        </div>


                        {/* Confirm password */}

                        <div className="form-group">

                            <label htmlFor="confirmPassword">
                                Xác nhận mật khẩu *
                            </label>

                            <div className="input-wrapper">

                                <span className="input-icon">
                                    •••
                                </span>

                                <input
                                    id="confirmPassword"
                                    type={
                                        showConfirmPassword
                                            ? "text"
                                            : "password"
                                    }
                                    name="confirmPassword"
                                    value={
                                        formData.confirmPassword
                                    }
                                    onChange={handleChange}
                                    placeholder="Nhập lại mật khẩu"
                                    autoComplete="new-password"
                                    disabled={loading}
                                />

                                <button
                                    type="button"
                                    className="password-toggle"
                                    onClick={() =>
                                        setShowConfirmPassword(
                                            (prev) => !prev
                                        )
                                    }
                                    tabIndex="-1"
                                >
                                    {showConfirmPassword
                                        ? "Ẩn"
                                        : "Hiện"}
                                </button>

                            </div>

                        </div>


                        {/* Terms */}

                        <label className="remember-me">

                            <input
                                type="checkbox"
                                required
                            />

                            <span>
                                Tôi đồng ý với điều khoản sử dụng
                                và chính sách bảo mật.
                            </span>

                        </label>


                        {/* Submit */}

                        <button
                            type="submit"
                            className="auth-button"
                            disabled={loading}
                        >

                            {loading ? (
                                <>
                                    <span className="spinner"></span>

                                    Đang tạo tài khoản...
                                </>
                            ) : (
                                <>
                                    Tạo tài khoản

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

                        <span>
                            Đã có tài khoản?
                        </span>

                        <Link to="/login">
                            Đăng nhập
                        </Link>

                    </div>
                </div>

            </div>

        </div>
    );
}

export default Register;
