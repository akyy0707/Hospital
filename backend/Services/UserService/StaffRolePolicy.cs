namespace backend.Services.UserService;

/// <summary>
/// Phạm vi quản lý của trưởng phòng nhân sự: chỉ các vai trò nhân viên hành chính / hỗ trợ.
/// ADMIN, HR_MANAGER, DOCTOR (cần hồ sơ bác sĩ do quản trị tạo) và PATIENT nằm ngoài phạm vi.
/// </summary>
public static class StaffRolePolicy
{
    public static readonly IReadOnlyList<string> HrManageableRoles =
    [
        "RECEPTIONIST",
        "NURSE",
        "TECHNICIAN",
        "PHARMACIST",
        "CASHIER",
        "ACCOUNTANT"
    ];

    public static bool IsHrManageableRole(string? role) =>
        role != null && HrManageableRoles.Contains(role.Trim().ToUpperInvariant());

    /// <summary>Tài khoản thuộc phạm vi HR khi có ít nhất một vai trò và mọi vai trò đều nằm trong danh sách.</summary>
    public static bool IsHrManageableUser(IEnumerable<string> roles)
    {
        var list = roles.ToList();
        return list.Count > 0 && list.All(IsHrManageableRole);
    }
}
