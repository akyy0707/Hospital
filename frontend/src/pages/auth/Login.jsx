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

    function handleChange(e) {
        const { name, value } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));
    }

    async function handleSubmit(e) {
        e.preventDefault();

        setError("");

        if (!formData.usernameOrEmail || !formData.password) {
            setError("Vui lòng nhập đầy đủ thông tin.");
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
            } else if (destination) {
                navigate(destination, {
                    replace: true,
                    state: requestedLocation?.state,
                });
            } else {
                navigate("/dashboard");
            }
        } catch (err) {
            setError(err.message || "Đăng nhập thất bại.");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="auth-page">
            <div className="auth-card">
                <div className="auth-header">
                    <h1>Đăng nhập</h1>
                    <p>Đăng nhập vào hệ thống bệnh viện</p>
                </div>

                <div className="auth-message">
                    {error ? (
                        <div className="auth-error">
                            {error}
                        </div>
                    ) : null}
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label>
                            Username hoặc Email
                        </label>

                        <input
                            type="text"
                            name="usernameOrEmail"
                            value={formData.usernameOrEmail}
                            onChange={handleChange}
                            placeholder="Nhập username hoặc email"
                        />
                    </div>

                    <div className="form-group">
                        <label>
                            Mật khẩu
                        </label>

                        <input
                            type="password"
                            name="password"
                            value={formData.password}
                            onChange={handleChange}
                            placeholder="Nhập mật khẩu"
                        />
                    </div>

                    <div className="auth-forgot">
                        <Link to="/forgot-password">
                            Quên mật khẩu?
                        </Link>
                    </div>

                    <button
                        type="submit"
                        className="auth-button"
                        disabled={loading}
                    >
                        {loading ? "Đang đăng nhập..." : "Đăng nhập"}
                    </button>
                </form>

                <div className="auth-footer">
                    Chưa có tài khoản?{" "}
                    <Link to="/register">
                        Đăng ký
                    </Link>
                </div>
            </div>
        </div>
    );
}

export default Login;