import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { forgotPassword } from "../../services/authService";
import "../../styles/Auth.css";

function ForgotPassword() {
    const navigate = useNavigate();

    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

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

            // Backend trả về:
            // {
            //   "message": "...",
            //   "resetToken": "..."
            // }

            if (data?.resetToken) {
                // Tự động chuyển sang trang reset password
                navigate(
                    `/reset-password?token=${encodeURIComponent(
                        data.resetToken
                    )}`
                );

                return;
            }

            setError(
                "Email không tồn tại"
            );
        } catch (err) {
            setError(
                err.message ||
                "Không thể thực hiện yêu cầu."
            );
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="auth-page">
            <div className="auth-card">

                <div className="auth-header">
                    <h1>Quên mật khẩu</h1>

                    <p>
                        Nhập email để đặt lại mật khẩu
                    </p>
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
                        <label>Email</label>

                        <input
                            type="email"
                            value={email}
                            onChange={(e) =>
                                setEmail(e.target.value)
                            }
                            placeholder="example@gmail.com"
                            disabled={loading}
                        />
                    </div>

                    <button
                        type="submit"
                        className="auth-button"
                        disabled={loading}
                    >
                        {loading
                            ? "Đang xử lý..."
                            : "Gửi yêu cầu"}
                    </button>

                </form>

                <div className="auth-footer">
                    <Link to="/login">
                        ← Quay lại đăng nhập
                    </Link>
                </div>

            </div>
        </div>
    );
}

export default ForgotPassword;
