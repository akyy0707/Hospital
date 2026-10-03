import { useState } from "react";
import {
    Link,
    useNavigate,
    useSearchParams,
} from "react-router-dom";
import { resetPassword } from "../../services/authService";
import "../../styles/Auth.css";

function ResetPassword() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    // Lấy token từ URL
    const token = searchParams.get("token") || "";

    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] =
        useState("");

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [showPassword, setShowPassword] =
        useState(false);

    const [showConfirmPassword, setShowConfirmPassword] =
        useState(false);


    function handlePasswordChange(e) {
        setNewPassword(e.target.value);

        if (error) {
            setError("");
        }
    }


    function handleConfirmPasswordChange(e) {
        setConfirmPassword(e.target.value);

        if (error) {
            setError("");
        }
    }


    async function handleSubmit(e) {
        e.preventDefault();

        setError("");
        setSuccess("");


        // ============================================
        // CHECK TOKEN
        // ============================================

        if (!token) {
            setError(
                "Không tìm thấy reset token. Vui lòng thực hiện lại quá trình quên mật khẩu."
            );

            return;
        }


        // ============================================
        // VALIDATE PASSWORD
        // ============================================

        if (!newPassword) {
            setError(
                "Vui lòng nhập mật khẩu mới."
            );

            return;
        }


        if (newPassword.length < 6) {
            setError(
                "Mật khẩu phải có ít nhất 6 ký tự."
            );

            return;
        }


        if (!confirmPassword) {
            setError(
                "Vui lòng xác nhận mật khẩu mới."
            );

            return;
        }


        if (newPassword !== confirmPassword) {
            setError(
                "Mật khẩu xác nhận không khớp."
            );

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


            // Chuyển về Login sau 1.5 giây

            setTimeout(() => {
                navigate("/login");
            }, 1500);

        } catch (err) {

            setError(
                err.message ||
                "Không thể đặt lại mật khẩu. Vui lòng thử lại."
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
                            BẢO MẬT TÀI KHOẢN
                        </span>

                        <h1>
                            Thiết lập mật khẩu
                            <br />
                            <span>mới & an toàn.</span>
                        </h1>

                        <p>
                            Tạo một mật khẩu mới để bảo vệ tài khoản
                            và tiếp tục sử dụng hệ thống bệnh viện
                            một cách an toàn.
                        </p>


                        <div className="intro-features">

                            <div className="intro-feature">

                                <div className="feature-icon">
                                    ✓
                                </div>

                                <div>
                                    <strong>
                                        Mật khẩu tối thiểu 6 ký tự
                                    </strong>

                                    <span>
                                        Sử dụng mật khẩu đủ dài và
                                        khó đoán.
                                    </span>
                                </div>

                            </div>


                            <div className="intro-feature">

                                <div className="feature-icon">
                                    ✓
                                </div>

                                <div>
                                    <strong>
                                        Xác nhận mật khẩu
                                    </strong>

                                    <span>
                                        Nhập lại mật khẩu để đảm bảo
                                        thông tin chính xác.
                                    </span>
                                </div>

                            </div>


                            <div className="intro-feature">

                                <div className="feature-icon">
                                    ✓
                                </div>

                                <div>
                                    <strong>
                                        Đăng nhập an toàn
                                    </strong>

                                    <span>
                                        Sau khi hoàn tất bạn có thể
                                        đăng nhập bằng mật khẩu mới.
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
                            Đặt lại mật khẩu
                        </h1>

                        <p>
                            Tạo mật khẩu mới cho tài khoản của bạn
                        </p>

                    </div>


                    {/* Messages */}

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
                        INVALID TOKEN
                    ================================================= */}

                    {!token ? (

                        <div>

                            <div className="auth-error">

                                <span className="message-icon">
                                    !
                                </span>

                                <span>
                                    Reset token không tồn tại
                                    hoặc không hợp lệ.
                                </span>

                            </div>


                            <div className="auth-footer invalid-token-footer">

                                <Link to="/forgot-password">
                                    ← Quay lại quên mật khẩu
                                </Link>

                            </div>

                        </div>

                    ) : (

                        /* =================================================
                           RESET FORM
                        ================================================= */

                        <form
                            className="auth-form"
                            onSubmit={handleSubmit}
                        >

                            {/* New password */}

                            <div className="form-group">

                                <label htmlFor="newPassword">
                                    Mật khẩu mới
                                </label>

                                <div className="input-wrapper">

                                    <span className="input-icon">
                                        •••
                                    </span>

                                    <input
                                        id="newPassword"
                                        type={
                                            showPassword
                                                ? "text"
                                                : "password"
                                        }
                                        value={newPassword}
                                        onChange={
                                            handlePasswordChange
                                        }
                                        placeholder="Tối thiểu 6 ký tự"
                                        autoComplete="new-password"
                                        disabled={loading}
                                    />

                                    <button
                                        type="button"
                                        className="password-toggle"
                                        onClick={() =>
                                            setShowPassword(
                                                (prev) =>
                                                    !prev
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
                                    Xác nhận mật khẩu mới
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
                                        value={
                                            confirmPassword
                                        }
                                        onChange={
                                            handleConfirmPasswordChange
                                        }
                                        placeholder="Nhập lại mật khẩu mới"
                                        autoComplete="new-password"
                                        disabled={loading}
                                    />

                                    <button
                                        type="button"
                                        className="password-toggle"
                                        onClick={() =>
                                            setShowConfirmPassword(
                                                (prev) =>
                                                    !prev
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


                            {/* Password note */}

                            <div className="password-requirements">

                                <span>
                                    ✓
                                </span>

                                <span>
                                    Mật khẩu phải có ít nhất
                                    6 ký tự
                                </span>

                            </div>


                            {/* Submit */}

                            <button
                                type="submit"
                                className="auth-button"
                                disabled={loading}
                            >

                                {loading ? (
                                    <>
                                        <span className="spinner"></span>

                                        Đang đổi mật khẩu...
                                    </>
                                ) : (
                                    <>
                                        Đổi mật khẩu

                                        <span className="button-arrow">
                                            →
                                        </span>
                                    </>
                                )}

                            </button>

                        </form>
                    )}


                    {/* Divider */}

                    <div className="auth-divider">
                        <span>hoặc</span>
                    </div>


                    {/* Login */}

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

export default ResetPassword;
