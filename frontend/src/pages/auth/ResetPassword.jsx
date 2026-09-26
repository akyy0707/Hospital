import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { resetPassword } from "../../services/authService";
import "../../styles/Auth.css";

function ResetPassword() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    // Lấy token từ URL
    const token = searchParams.get("token") || "";

    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    async function handleSubmit(e) {
        e.preventDefault();

        setError("");
        setSuccess("");

        // Không có token
        if (!token) {
            setError(
                "Không tìm thấy reset token. Vui lòng thực hiện lại quá trình quên mật khẩu."
            );
            return;
        }

        // Kiểm tra mật khẩu
        if (!newPassword) {
            setError("Vui lòng nhập mật khẩu mới.");
            return;
        }

        if (newPassword.length < 6) {
            setError("Mật khẩu phải có ít nhất 6 ký tự.");
            return;
        }

        if (newPassword !== confirmPassword) {
            setError("Mật khẩu xác nhận không khớp.");
            return;
        }

        try {
            setLoading(true);

            const data = await resetPassword({
                token: token,
                newPassword: newPassword,
            });

            setSuccess(
                data?.message ||
                "Đổi mật khẩu thành công."
            );

            // Sau 1.5 giây chuyển về login
            setTimeout(() => {
                navigate("/login");
            }, 1500);

        } catch (err) {
            setError(
                err.message ||
                "Không thể đặt lại mật khẩu."
            );
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="auth-page">
            <div className="auth-card">

                <div className="auth-header">
                    <h1>Đặt lại mật khẩu</h1>

                    <p>
                        Nhập mật khẩu mới cho tài khoản của bạn
                    </p>
                </div>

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

                {!token ? (
                    <div>
                        <div className="auth-error">
                            Reset token không tồn tại hoặc không hợp lệ.
                        </div>

                        <div className="auth-footer">
                            <Link to="/forgot-password">
                                ← Quay lại quên mật khẩu
                            </Link>
                        </div>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit}>

                        <div className="form-group">
                            <label>
                                Mật khẩu mới
                            </label>

                            <input
                                type="password"
                                value={newPassword}
                                onChange={(e) =>
                                    setNewPassword(e.target.value)
                                }
                                placeholder="Nhập mật khẩu mới"
                                disabled={loading}
                            />
                        </div>

                        <div className="form-group">
                            <label>
                                Xác nhận mật khẩu mới
                            </label>

                            <input
                                type="password"
                                value={confirmPassword}
                                onChange={(e) =>
                                    setConfirmPassword(e.target.value)
                                }
                                placeholder="Nhập lại mật khẩu mới"
                                disabled={loading}
                            />
                        </div>

                        <button
                            type="submit"
                            className="auth-button"
                            disabled={loading}
                        >
                            {loading
                                ? "Đang đổi mật khẩu..."
                                : "Đổi mật khẩu"}
                        </button>

                    </form>
                )}

                <div className="auth-footer">
                    <Link to="/login">
                        ← Quay lại đăng nhập
                    </Link>
                </div>

            </div>
        </div>
    );
}

export default ResetPassword;