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
        setSuccess("");

        // Validate
        if (
            !formData.username ||
            !formData.email ||
            !formData.password ||
            !formData.fullName
        ) {
            setError("Vui lòng nhập đầy đủ các trường bắt buộc.");
            return;
        }

        if (formData.password !== formData.confirmPassword) {
            setError("Mật khẩu xác nhận không khớp.");
            return;
        }

        if (formData.password.length < 6) {
            setError("Mật khẩu phải có ít nhất 6 ký tự.");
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

            // Backend trả AuthResponse có token
            if (data?.token) {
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

                setSuccess("Đăng ký thành công.");

                setTimeout(() => {
                    navigate("/dashboard");
                }, 800);
            } else {
                setSuccess(
                    "Đăng ký thành công. Vui lòng đăng nhập."
                );

                setTimeout(() => {
                    navigate("/login");
                }, 800);
            }
        } catch (err) {
            setError(
                err.message || "Đăng ký thất bại."
            );
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="auth-page">

            <div className="auth-card register-card">

                {/* Header */}
                <div className="auth-header">
                    <h1>Đăng ký</h1>
                    <p>Tạo tài khoản bệnh nhân</p>
                </div>


                {/* Message */}
                <div className="auth-message">
                    {error ? (
                        <div className="auth-error">
                            {error}
                        </div>
                    ) : success ? (
                        <div className="auth-success">
                            {success}
                        </div>
                    ) : null}
                </div>


                {/* Register Form */}
                <form
                    className="auth-form"
                    onSubmit={handleSubmit}
                >

                    {/* Họ và tên */}
                    <div className="form-group">
                        <label>
                            Họ và tên *
                        </label>

                        <input
                            type="text"
                            name="fullName"
                            value={formData.fullName}
                            onChange={handleChange}
                            placeholder="Nguyễn Văn A"
                        />
                    </div>


                    {/* Username */}
                    <div className="form-group">
                        <label>
                            Username *
                        </label>

                        <input
                            type="text"
                            name="username"
                            value={formData.username}
                            onChange={handleChange}
                            placeholder="nguyenvana"
                        />
                    </div>


                    {/* Email */}
                    <div className="form-group">
                        <label>
                            Email *
                        </label>

                        <input
                            type="email"
                            name="email"
                            value={formData.email}
                            onChange={handleChange}
                            placeholder="example@gmail.com"
                        />
                    </div>


                    {/* Phone */}
                    <div className="form-group">
                        <label>
                            Số điện thoại
                        </label>

                        <input
                            type="text"
                            name="phone"
                            value={formData.phone}
                            onChange={handleChange}
                            placeholder="0123456789"
                        />
                    </div>


                    {/* Password */}
                    <div className="form-group">
                        <label>
                            Mật khẩu *
                        </label>

                        <input
                            type="password"
                            name="password"
                            value={formData.password}
                            onChange={handleChange}
                            placeholder="Nhập mật khẩu"
                        />
                    </div>


                    {/* Confirm Password */}
                    <div className="form-group">
                        <label>
                            Xác nhận mật khẩu *
                        </label>

                        <input
                            type="password"
                            name="confirmPassword"
                            value={formData.confirmPassword}
                            onChange={handleChange}
                            placeholder="Nhập lại mật khẩu"
                        />
                    </div>


                    {/* Submit */}
                    <button
                        type="submit"
                        className="auth-button"
                        disabled={loading}
                    >
                        {loading
                            ? "Đang đăng ký..."
                            : "Đăng ký"}
                    </button>

                </form>


                {/* Footer */}
                <div className="auth-footer">
                    Đã có tài khoản?{" "}

                    <Link to="/login">
                        Đăng nhập
                    </Link>
                </div>

            </div>

        </div>
    );
}

export default Register;
