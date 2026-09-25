import { useEffect, useState } from "react";
import patientService from "../../services/patientService";

function PatientProfilePage() {
    const [profile, setProfile] = useState(null);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [isEditing, setIsEditing] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    // File avatar được chọn
    const [avatarFile, setAvatarFile] = useState(null);

    // Preview avatar trước khi upload
    const [avatarPreview, setAvatarPreview] = useState("");

    const [form, setForm] = useState({
        fullName: "",
        phone: "",
        gender: "",
        dateOfBirth: "",
        address: "",
        cccd: "",
        emergencyContact: "",
        emergencyPhone: "",
        insuranceNumber: "",
        bloodType: "",
    });

    // =====================================================
    // AVATAR URL
    // =====================================================

    const getAvatarUrl = (avatarUrl) => {
        if (!avatarUrl) {
            return "";
        }

        if (
            avatarUrl.startsWith("http://") ||
            avatarUrl.startsWith("https://")
        ) {
            return avatarUrl;
        }

        return `http://localhost:5139${avatarUrl}`;
    };

    // =====================================================
    // LOAD PROFILE
    // =====================================================

    const loadProfile = async () => {
        try {
            setLoading(true);
            setError("");

            const response =
                await patientService.getMyProfile();

            const data =
                response?.data || response;

            setProfile(data);

            setForm({
                fullName: data.fullName || "",
                phone: data.phone || "",
                gender: data.gender || "",

                dateOfBirth: data.dateOfBirth
                    ? data.dateOfBirth.substring(0, 10)
                    : "",

                address: data.address || "",
                cccd: data.cccd || "",

                emergencyContact:
                    data.emergencyContact || "",

                emergencyPhone:
                    data.emergencyPhone || "",

                insuranceNumber:
                    data.insuranceNumber || "",

                bloodType:
                    data.bloodType || "",
            });
        } catch (err) {
            console.error(err);

            setError(
                err.response?.data?.message ||
                err.message ||
                "Không thể tải hồ sơ bệnh nhân."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadProfile();
    }, []);

    // =====================================================
    // HANDLE CHANGE
    // =====================================================

    const handleChange = (e) => {
        const {
            name,
            value,
        } = e.target;

        setForm((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    // =====================================================
    // SELECT AVATAR
    // =====================================================

    const handleAvatarChange = (e) => {
        const file = e.target.files?.[0];

        if (!file) {
            return;
        }

        // Kiểm tra loại file
        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp",
        ];

        if (!allowedTypes.includes(file.type)) {
            setError(
                "Chỉ hỗ trợ ảnh JPG, PNG hoặc WEBP."
            );

            e.target.value = "";
            return;
        }

        // Kiểm tra dung lượng
        const maxSize =
            5 * 1024 * 1024;

        if (file.size > maxSize) {
            setError(
                "Ảnh không được vượt quá 5MB."
            );

            e.target.value = "";
            return;
        }

        setError("");

        // Lưu file
        setAvatarFile(file);

        // Xóa preview cũ
        if (avatarPreview) {
            URL.revokeObjectURL(
                avatarPreview
            );
        }

        // Tạo preview
        const preview =
            URL.createObjectURL(file);

        setAvatarPreview(preview);
    };

    // =====================================================
    // UPDATE PROFILE
    // =====================================================

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            setSaving(true);
            setError("");
            setSuccess("");

            // =============================================
            // 1. UPDATE THÔNG TIN
            // =============================================

            const payload = {
                ...form,

                dateOfBirth:
                    form.dateOfBirth || null,
            };

            const profileResponse =
                await patientService.updateMyProfile(
                    payload
                );

            let updatedProfile =
                profileResponse?.data ||
                profileResponse;

            // =============================================
            // 2. UPLOAD AVATAR NẾU CÓ CHỌN
            // =============================================

            if (avatarFile) {
                const avatarResponse =
                    await patientService.uploadAvatar(
                        avatarFile
                    );

                updatedProfile =
                    avatarResponse?.data ||
                    avatarResponse;
            }

            // =============================================
            // 3. UPDATE UI
            // =============================================

            setProfile(
                updatedProfile
            );

            setAvatarFile(null);

            if (avatarPreview) {
                URL.revokeObjectURL(
                    avatarPreview
                );
            }

            setAvatarPreview("");

            setIsEditing(false);

            setSuccess(
                "Cập nhật thông tin thành công."
            );

            setTimeout(() => {
                setSuccess("");
            }, 3000);

        } catch (err) {
            console.error(err);

            setError(
                err.response?.data?.message ||
                err.message ||
                "Không thể cập nhật hồ sơ."
            );
        } finally {
            setSaving(false);
        }
    };

    // =====================================================
    // CANCEL
    // =====================================================

    const handleCancel = () => {
        if (!profile) {
            return;
        }

        setForm({
            fullName:
                profile.fullName || "",

            phone:
                profile.phone || "",

            gender:
                profile.gender || "",

            dateOfBirth:
                profile.dateOfBirth
                    ? profile.dateOfBirth.substring(
                          0,
                          10
                      )
                    : "",

            address:
                profile.address || "",

            cccd:
                profile.cccd || "",

            emergencyContact:
                profile.emergencyContact || "",

            emergencyPhone:
                profile.emergencyPhone || "",

            insuranceNumber:
                profile.insuranceNumber || "",

            bloodType:
                profile.bloodType || "",
        });

        setAvatarFile(null);

        if (avatarPreview) {
            URL.revokeObjectURL(
                avatarPreview
            );
        }

        setAvatarPreview("");

        setIsEditing(false);
        setError("");
    };

    // =====================================================
    // LOADING
    // =====================================================

    if (loading) {
        return (
            <div
                style={{
                    backgroundColor: "#f7faff",
                    minHeight: "70vh",
                }}
            >
                <div className="container py-5">
                    <div className="text-center py-5">
                        <div
                            className="spinner-border text-primary"
                            role="status"
                        />

                        <p className="mt-3 text-muted">
                            Đang tải hồ sơ...
                        </p>
                    </div>
                </div>
            </div>
        );
    }

    // =====================================================
    // PROFILE NOT FOUND
    // =====================================================

    if (!profile) {
        return (
            <div
                style={{
                    backgroundColor: "#f7faff",
                    minHeight: "70vh",
                }}
            >
                <div className="container py-5">
                    <div className="alert alert-danger">
                        <i className="bi bi-exclamation-circle me-2" />

                        {error ||
                            "Không tìm thấy hồ sơ bệnh nhân."}
                    </div>

                    <button
                        className="btn btn-primary"
                        onClick={loadProfile}
                    >
                        <i className="bi bi-arrow-clockwise me-2" />

                        Thử lại
                    </button>
                </div>
            </div>
        );
    }

    // =====================================================
    // PAGE
    // =====================================================

    return (
        <div
            style={{
                backgroundColor: "#f7faff",
                minHeight: "70vh",
            }}
        >
            {/* =================================================
                PAGE HEADER
            ================================================= */}

            <section
                className="py-5"
                style={{
                    background:
                        "linear-gradient(135deg, #0d6efd 0%, #0b5ed7 100%)",
                }}
            >
                <div className="container">
                    <div className="text-white">
                        <div
                            className="small mb-2"
                            style={{
                                opacity: 0.75,
                                letterSpacing: "1px",
                            }}
                        >
                            CỔNG THÔNG TIN NGƯỜI BỆNH
                        </div>

                        <h1 className="fw-bold mb-2">
                            Hồ sơ bệnh nhân
                        </h1>

                        <p className="mb-0 opacity-75">
                            Quản lý và cập nhật thông tin
                            cá nhân của bạn.
                        </p>
                    </div>
                </div>
            </section>

            {/* =================================================
                CONTENT
            ================================================= */}

            <section className="py-5">
                <div className="container">

                    {/* ERROR */}

                    {error && (
                        <div
                            className="alert alert-danger d-flex align-items-center"
                            role="alert"
                        >
                            <i className="bi bi-exclamation-circle me-2" />

                            <span>
                                {error}
                            </span>
                        </div>
                    )}

                    {/* SUCCESS */}

                    {success && (
                        <div
                            className="alert alert-success d-flex align-items-center"
                            role="alert"
                        >
                            <i className="bi bi-check-circle me-2" />

                            <span>
                                {success}
                            </span>
                        </div>
                    )}

                    <div className="row g-4">

                        {/* =================================================
                            LEFT PROFILE CARD
                        ================================================= */}

                        <div className="col-lg-4">

                            <div
                                className="card border-0 shadow-sm h-100"
                                style={{
                                    borderRadius: "14px",
                                }}
                            >
                                <div className="card-body text-center p-4">

                                    {/* AVATAR */}

                                    <div
                                        className="mx-auto mb-4 d-flex align-items-center justify-content-center"
                                        style={{
                                            width: "130px",
                                            height: "130px",
                                            borderRadius: "50%",
                                            backgroundColor: "#eaf3ff",
                                            overflow: "hidden",
                                            border:
                                                "5px solid white",
                                            boxShadow:
                                                "0 4px 15px rgba(0,0,0,0.12)",
                                        }}
                                    >
                                        {avatarPreview ? (

                                            <img
                                                src={
                                                    avatarPreview
                                                }
                                                alt="Ảnh xem trước"
                                                style={{
                                                    width:
                                                        "100%",
                                                    height:
                                                        "100%",
                                                    objectFit:
                                                        "cover",
                                                }}
                                            />

                                        ) : profile.avatarUrl ? (

                                            <img
                                                src={getAvatarUrl(
                                                    profile.avatarUrl
                                                )}
                                                alt="Ảnh đại diện"
                                                style={{
                                                    width:
                                                        "100%",
                                                    height:
                                                        "100%",
                                                    objectFit:
                                                        "cover",
                                                }}
                                            />

                                        ) : (

                                            <i
                                                className="bi bi-person-fill text-primary"
                                                style={{
                                                    fontSize:
                                                        "65px",
                                                }}
                                            />

                                        )}
                                    </div>

                                    {/* NAME */}

                                    <h4 className="fw-bold mb-1">
                                        {profile.fullName ||
                                            "Chưa cập nhật"}
                                    </h4>

                                    {/* EMAIL */}

                                    <p className="text-muted mb-4">
                                        {profile.email}
                                    </p>

                                    {/* PATIENT CODE */}

                                    <div
                                        className="p-3 rounded-3 mb-3"
                                        style={{
                                            backgroundColor:
                                                "#f7faff",
                                        }}
                                    >
                                        <small className="text-muted d-block mb-1">
                                            Mã bệnh nhân
                                        </small>

                                        <span
                                            className="fw-bold text-primary"
                                            style={{
                                                fontSize:
                                                    "18px",
                                            }}
                                        >
                                            {profile.patientCode ||
                                                "Chưa có"}
                                        </span>
                                    </div>

                                    {/* STATUS */}

                                    <span
                                        className="badge px-3 py-2"
                                        style={{
                                            backgroundColor:
                                                "#e8f8ef",
                                            color:
                                                "#198754",
                                        }}
                                    >
                                        <i className="bi bi-check-circle me-1" />

                                        Hồ sơ đang hoạt động
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* =================================================
                            RIGHT FORM
                        ================================================= */}

                        <div className="col-lg-8">

                            <div
                                className="card border-0 shadow-sm"
                                style={{
                                    borderRadius: "14px",
                                }}
                            >
                                <div className="card-body p-4 p-lg-5">

                                    {/* TITLE */}

                                    <div className="d-flex justify-content-between align-items-center mb-4">

                                        <div>
                                            <h4 className="fw-bold mb-1">
                                                <i className="bi bi-person-vcard text-primary me-2" />

                                                Thông tin cá nhân
                                            </h4>

                                            <p className="text-muted mb-0">
                                                Thông tin của bạn
                                            </p>
                                        </div>

                                        {!isEditing && (
                                            <button
                                                type="button"
                                                className="btn btn-outline-primary"
                                                onClick={() =>
                                                    setIsEditing(
                                                        true
                                                    )
                                                }
                                            >
                                                <i className="bi bi-pencil me-2" />

                                                Chỉnh sửa
                                            </button>
                                        )}
                                    </div>

                                    <form
                                        onSubmit={
                                            handleSubmit
                                        }
                                    >

                                        {/* =================================================
                                            AVATAR UPLOAD
                                        ================================================= */}

                                        <div className="mb-5">

                                            <label className="form-label fw-semibold">
                                                <i className="bi bi-image me-2 text-primary" />

                                                Ảnh đại diện
                                            </label>

                                            <div className="d-flex align-items-center gap-4">

                                                {/* PREVIEW */}

                                                <div
                                                    style={{
                                                        width:
                                                            "100px",
                                                        height:
                                                            "100px",
                                                        borderRadius:
                                                            "50%",
                                                        overflow:
                                                            "hidden",
                                                        backgroundColor:
                                                            "#eaf3ff",
                                                        border:
                                                            "3px solid #e9f2ff",
                                                        flexShrink:
                                                            0,
                                                    }}
                                                >
                                                    {avatarPreview ? (

                                                        <img
                                                            src={
                                                                avatarPreview
                                                            }
                                                            alt="Preview"
                                                            style={{
                                                                width:
                                                                    "100%",
                                                                height:
                                                                    "100%",
                                                                objectFit:
                                                                    "cover",
                                                            }}
                                                        />

                                                    ) : profile.avatarUrl ? (

                                                        <img
                                                            src={getAvatarUrl(
                                                                profile.avatarUrl
                                                            )}
                                                            alt="Avatar"
                                                            style={{
                                                                width:
                                                                    "100%",
                                                                height:
                                                                    "100%",
                                                                objectFit:
                                                                    "cover",
                                                            }}
                                                        />

                                                    ) : (

                                                        <div
                                                            className="w-100 h-100 d-flex align-items-center justify-content-center"
                                                        >
                                                            <i
                                                                className="bi bi-person-fill text-primary"
                                                                style={{
                                                                    fontSize:
                                                                        "45px",
                                                                }}
                                                            />
                                                        </div>

                                                    )}
                                                </div>

                                                {/* FILE */}

                                                {isEditing && (
                                                    <div>

                                                        <label
                                                            htmlFor="avatarInput"
                                                            className="btn btn-outline-primary"
                                                            style={{
                                                                cursor:
                                                                    "pointer",
                                                            }}
                                                        >
                                                            <i className="bi bi-camera me-2" />

                                                            Chọn ảnh
                                                        </label>

                                                        <input
                                                            id="avatarInput"
                                                            type="file"
                                                            accept="image/jpeg,image/png,image/webp"
                                                            onChange={
                                                                handleAvatarChange
                                                            }
                                                            style={{
                                                                display:
                                                                    "none",
                                                            }}
                                                        />

                                                        <div className="small text-muted mt-2">
                                                            JPG, PNG,
                                                            WEBP
                                                            <br />
                                                            Tối đa 5MB
                                                        </div>

                                                        {avatarFile && (
                                                            <div className="small text-success mt-2">
                                                                <i className="bi bi-check-circle me-1" />

                                                                {avatarFile.name}
                                                            </div>
                                                        )}
                                                    </div>
                                                )}

                                            </div>
                                        </div>

                                        {/* =================================================
                                            BASIC INFORMATION
                                        ================================================= */}

                                        <div className="row g-4">

                                            {/* FULL NAME */}

                                            <div className="col-md-6">

                                                <label className="form-label fw-semibold">
                                                    Họ và tên
                                                </label>

                                                <input
                                                    type="text"
                                                    name="fullName"
                                                    value={
                                                        form.fullName
                                                    }
                                                    onChange={
                                                        handleChange
                                                    }
                                                    disabled={
                                                        !isEditing
                                                    }
                                                    className="form-control"
                                                    placeholder="Nhập họ và tên"
                                                />
                                            </div>

                                            {/* USERNAME */}

                                            <div className="col-md-6">

                                                <label className="form-label fw-semibold">
                                                    Tên đăng nhập
                                                </label>

                                                <input
                                                    type="text"
                                                    value={
                                                        profile.username ||
                                                        ""
                                                    }
                                                    disabled
                                                    className="form-control bg-light"
                                                />
                                            </div>

                                            {/* EMAIL */}

                                            <div className="col-md-6">

                                                <label className="form-label fw-semibold">
                                                    Email
                                                </label>

                                                <input
                                                    type="email"
                                                    value={
                                                        profile.email ||
                                                        ""
                                                    }
                                                    disabled
                                                    className="form-control bg-light"
                                                />
                                            </div>

                                            {/* PHONE */}

                                            <div className="col-md-6">

                                                <label className="form-label fw-semibold">
                                                    Số điện thoại
                                                </label>

                                                <input
                                                    type="tel"
                                                    name="phone"
                                                    value={
                                                        form.phone
                                                    }
                                                    onChange={
                                                        handleChange
                                                    }
                                                    disabled={
                                                        !isEditing
                                                    }
                                                    className="form-control"
                                                    placeholder="Nhập số điện thoại"
                                                />
                                            </div>

                                            {/* DATE */}

                                            <div className="col-md-6">

                                                <label className="form-label fw-semibold">
                                                    Ngày sinh
                                                </label>

                                                <input
                                                    type="date"
                                                    name="dateOfBirth"
                                                    value={
                                                        form.dateOfBirth
                                                    }
                                                    onChange={
                                                        handleChange
                                                    }
                                                    disabled={
                                                        !isEditing
                                                    }
                                                    className="form-control"
                                                />
                                            </div>

                                            {/* GENDER */}

                                            <div className="col-md-6">

                                                <label className="form-label fw-semibold">
                                                    Giới tính
                                                </label>

                                                <select
                                                    name="gender"
                                                    value={
                                                        form.gender
                                                    }
                                                    onChange={
                                                        handleChange
                                                    }
                                                    disabled={
                                                        !isEditing
                                                    }
                                                    className="form-select"
                                                >
                                                    <option value="">
                                                        Chưa cập nhật
                                                    </option>

                                                    <option value="Nam">
                                                        Nam
                                                    </option>

                                                    <option value="Nữ">
                                                        Nữ
                                                    </option>

                                                    <option value="Khác">
                                                        Khác
                                                    </option>
                                                </select>
                                            </div>

                                            {/* ADDRESS */}

                                            <div className="col-12">

                                                <label className="form-label fw-semibold">
                                                    Địa chỉ
                                                </label>

                                                <input
                                                    type="text"
                                                    name="address"
                                                    value={
                                                        form.address
                                                    }
                                                    onChange={
                                                        handleChange
                                                    }
                                                    disabled={
                                                        !isEditing
                                                    }
                                                    className="form-control"
                                                    placeholder="Nhập địa chỉ"
                                                />
                                            </div>
                                        </div>

                                        {/* =================================================
                                            MEDICAL
                                        ================================================= */}

                                        <hr className="my-5" />

                                        <div className="mb-4">

                                            <h4 className="fw-bold mb-1">
                                                <i className="bi bi-heart-pulse text-primary me-2" />

                                                Thông tin y tế
                                            </h4>

                                            <p className="text-muted">
                                                Thông tin phục vụ
                                                quá trình khám chữa
                                                bệnh.
                                            </p>
                                        </div>

                                        <div className="row g-4">

                                            {/* CCCD */}

                                            <div className="col-md-6">

                                                <label className="form-label fw-semibold">
                                                    CCCD
                                                </label>

                                                <input
                                                    type="text"
                                                    name="cccd"
                                                    value={
                                                        form.cccd
                                                    }
                                                    onChange={
                                                        handleChange
                                                    }
                                                    disabled={
                                                        !isEditing
                                                    }
                                                    className="form-control"
                                                    placeholder="Nhập số CCCD"
                                                />
                                            </div>

                                            {/* INSURANCE */}

                                            <div className="col-md-6">

                                                <label className="form-label fw-semibold">
                                                    Số BHYT
                                                </label>

                                                <input
                                                    type="text"
                                                    name="insuranceNumber"
                                                    value={
                                                        form.insuranceNumber
                                                    }
                                                    onChange={
                                                        handleChange
                                                    }
                                                    disabled={
                                                        !isEditing
                                                    }
                                                    className="form-control"
                                                    placeholder="Nhập số BHYT"
                                                />
                                            </div>

                                            {/* BLOOD */}

                                            <div className="col-md-6">

                                                <label className="form-label fw-semibold">
                                                    Nhóm máu
                                                </label>

                                                <select
                                                    name="bloodType"
                                                    value={
                                                        form.bloodType
                                                    }
                                                    onChange={
                                                        handleChange
                                                    }
                                                    disabled={
                                                        !isEditing
                                                    }
                                                    className="form-select"
                                                >
                                                    <option value="">
                                                        Chưa cập nhật
                                                    </option>

                                                    <option value="A+">
                                                        A+
                                                    </option>

                                                    <option value="A-">
                                                        A-
                                                    </option>

                                                    <option value="B+">
                                                        B+
                                                    </option>

                                                    <option value="B-">
                                                        B-
                                                    </option>

                                                    <option value="AB+">
                                                        AB+
                                                    </option>

                                                    <option value="AB-">
                                                        AB-
                                                    </option>

                                                    <option value="O+">
                                                        O+
                                                    </option>

                                                    <option value="O-">
                                                        O-
                                                    </option>
                                                </select>
                                            </div>
                                        </div>

                                        {/* =================================================
                                            EMERGENCY
                                        ================================================= */}

                                        <hr className="my-5" />

                                        <div className="mb-4">

                                            <h4 className="fw-bold mb-1">
                                                <i className="bi bi-telephone text-primary me-2" />

                                                Người liên hệ khẩn cấp
                                            </h4>

                                            <p className="text-muted">
                                                Thông tin người thân
                                                trong trường hợp khẩn
                                                cấp.
                                            </p>
                                        </div>

                                        <div className="row g-4">

                                            <div className="col-md-6">

                                                <label className="form-label fw-semibold">
                                                    Người liên hệ
                                                </label>

                                                <input
                                                    type="text"
                                                    name="emergencyContact"
                                                    value={
                                                        form.emergencyContact
                                                    }
                                                    onChange={
                                                        handleChange
                                                    }
                                                    disabled={
                                                        !isEditing
                                                    }
                                                    className="form-control"
                                                    placeholder="Tên người liên hệ"
                                                />
                                            </div>

                                            <div className="col-md-6">

                                                <label className="form-label fw-semibold">
                                                    Số điện thoại
                                                </label>

                                                <input
                                                    type="tel"
                                                    name="emergencyPhone"
                                                    value={
                                                        form.emergencyPhone
                                                    }
                                                    onChange={
                                                        handleChange
                                                    }
                                                    disabled={
                                                        !isEditing
                                                    }
                                                    className="form-control"
                                                    placeholder="Số điện thoại"
                                                />
                                            </div>
                                        </div>

                                        {/* =================================================
                                            ACTION BUTTONS
                                        ================================================= */}

                                        {isEditing && (
                                            <div
                                                className="d-flex justify-content-end gap-2 mt-5 pt-4"
                                                style={{
                                                    borderTop:
                                                        "1px solid #e9ecef",
                                                }}
                                            >

                                                <button
                                                    type="button"
                                                    className="btn btn-light px-4"
                                                    onClick={
                                                        handleCancel
                                                    }
                                                    disabled={
                                                        saving
                                                    }
                                                >
                                                    Hủy
                                                </button>

                                                <button
                                                    type="submit"
                                                    className="btn btn-primary px-4"
                                                    disabled={
                                                        saving
                                                    }
                                                >
                                                    {saving ? (
                                                        <>
                                                            <span
                                                                className="spinner-border spinner-border-sm me-2"
                                                                role="status"
                                                            />

                                                            Đang lưu...
                                                        </>
                                                    ) : (
                                                        <>
                                                            <i className="bi bi-check-lg me-2" />

                                                            Lưu thay đổi
                                                        </>
                                                    )}
                                                </button>

                                            </div>
                                        )}

                                    </form>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}

export default PatientProfilePage;