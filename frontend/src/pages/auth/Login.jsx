import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { loginUser } from "../../services/authService";
import "../../styles/Auth.css";

function Login() {
    const navigate = useNavigate();
    const location = useLocation();

    const [formData, setFormData] = useState({
        usernameOrEmail: "",
        password: "",
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [showPassword, setShowPassword] = useState(false);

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

        if (!formData.usernameOrEmail || !formData.password) {
            setError("Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.");
            return;
        }

        try {
            setLoading(true);

            const data = await loginUser(formData);

            localStorage.setItem("token", data.token);

            localStorage.setItem(
                "user",
                JSON.stringify({
                    userId: data.userId,
                    username: data.username,
                    email: data.email,
                    fullName: data.fullName,
                    avatarUrl: data.avatarUrl || null,
                    role: data.role,
                })
            );
            window.dispatchEvent(new Event("auth-changed"));

            const role = String(data.role || "").toUpperCase();
            const requestedLocation = location.state?.from;
            const returnUrl = new URLSearchParams(location.search).get("returnUrl");
            const destination = requestedLocation
                ? `${requestedLocation.pathname}${requestedLocation.search}${requestedLocation.hash}`
                : returnUrl?.startsWith("/") && !returnUrl.startsWith("//")
                    ? returnUrl
                    : null;

            if (role === "ADMIN") {
                navigate("/admin");
            } else if (role === "DOCTOR") {
                navigate("/doctor");
            } else if (role === "PHARMACIST") {
                navigate("/pharmacy");
            } else if (role === "CASHIER") {
                navigate("/cashier");
            } else if (role === "RECEPTIONIST") {
                navigate("/reception");
            } else if (role === "NURSE") {
                navigate("/nurse");
            } else if (role === "TECHNICIAN") {
                navigate("/technician");
            } else if (role === "ACCOUNTANT") {
                navigate("/accounting");
            } else if (role === "HR_MANAGER") {
                navigate("/hr");
            } else if (destination) {
                navigate(destination, {
                    replace: true,
                    state: requestedLocation?.state,
                });
            } else {
                navigate("/dashboard");
            }
        } catch (err) {
            setError(
                err.message ||
                "Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin."
            );
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="auth-page">
            <div className="auth-background-shape shape-one"></div>
            <div className="auth-background-shape shape-two"></div>

            <div className="auth-container">

                {/* LEFT SIDE */}
                <div className="auth-intro">
                    <div className="hospital-logo">
                        <div className="logo-icon">
                            +
                        </div>

                        <div>
                            <strong>HOSPITAL</strong>
                            <span>HealHub</span>
                        </div>
                    </div>

                    <div className="intro-content">
                        <span className="intro-badge">
                            HỆ THỐNG BỆNH VIỆN
                        </span>

                        <h1>
                            Chăm sóc sức khỏe
                            <br />
                            <span>thông minh hơn.</span>
                        </h1>

                        <p>
                            Quản lý thông tin bệnh nhân, lịch khám,
                            bác sĩ và dịch vụ y tế một cách nhanh chóng,
                            chính xác và an toàn.
                        </p>

                        <div className="intro-features">
                            <div className="intro-feature">
                                <div className="feature-icon">✓</div>
                                <div>
                                    <strong>Quản lý tập trung</strong>
                                    <span>
                                        Tất cả dữ liệu được quản lý trên một hệ thống.
                                    </span>
                                </div>
                            </div>

                            <div className="intro-feature">
                                <div className="feature-icon">✓</div>
                                <div>
                                    <strong>Bảo mật & an toàn</strong>
                                    <span>
                                        Thông tin được bảo vệ và kiểm soát truy cập.
                                    </span>
                                </div>
                            </div>

                            <div className="intro-feature">
                                <div className="feature-icon">✓</div>
                                <div>
                                    <strong>Trải nghiệm hiện đại</strong>
                                    <span>
                                        Giao diện đơn giản, nhanh chóng và dễ sử dụng.
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="auth-intro-footer">
                        © 2026 Hospital Management System
                    </div>
                </div>

                {/* RIGHT SIDE */}
                <div className="auth-card login-card">

                    <div className="mobile-logo">
                        <div className="logo-icon">+</div>
                        <div>
                            <strong>HOSPITAL</strong>
                            <span>HealHub</span>
                        </div>
                    </div>

                    <div className="auth-header">
                        <h1>Chào mừng trở lại</h1>

                        <p>
                            Đăng nhập để tiếp tục sử dụng hệ thống
                        </p>
                    </div>

                    <div className="auth-message">
                        {error && (
                            <div className="auth-error">
                                <span className="message-icon">!</span>
                                <span>{error}</span>
                            </div>
                        )}
                    </div>

                    <form
                        className="auth-form"
                        onSubmit={handleSubmit}
                    >
                        <div className="form-group">
                            <label htmlFor="usernameOrEmail">
                                Username hoặc Email
                            </label>

                            <div className="input-wrapper">
                                <input
                                    id="usernameOrEmail"
                                    type="text"
                                    name="usernameOrEmail"
                                    value={formData.usernameOrEmail}
                                    onChange={handleChange}
                                    placeholder="Nhập username hoặc email"
                                    autoComplete="username"
                                    disabled={loading}
                                />
                            </div>
                        </div>

                        <div className="form-group">
                            <div className="label-row">
                                <label htmlFor="password">
                                    Mật khẩu
                                </label>
                            </div>

                            <div className="input-wrapper">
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
                                    placeholder="Nhập mật khẩu"
                                    autoComplete="current-password"
                                    disabled={loading}
                                />

                                <button
                                    type="button"
                                    className="password-toggle"
                                    onClick={() =>
                                        setShowPassword((prev) => !prev)
                                    }
                                    tabIndex="-1"
                                >
                                    {showPassword ? "Ẩn" : "Hiện"}
                                </button>
                            </div>
                        </div>

                        <label className="remember-me">
                            {/* <input type="checkbox" />

                            <span>
                                Ghi nhớ đăng nhập
                            </span> */}

                            <Link to="/forgot-password">
                                    Quên mật khẩu?
                                </Link>
                        </label>

                        <button
                            type="submit"
                            className="auth-button"
                            disabled={loading}
                        >
                            {loading ? (
                                <>
                                    <span className="spinner"></span>
                                    Đang đăng nhập...
                                </>
                            ) : (
                                <>
                                    Đăng nhập
                                    <span className="button-arrow">
                                        →
                                    </span>
                                </>
                            )}
                        </button>
                    </form>

                    <div className="auth-divider">
                        <span>hoặc</span>
                    </div>

                    <div className="auth-footer">
                        <span>Chưa có tài khoản?</span>

                        <Link to="/register">
                            Tạo tài khoản mới
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default Login;
