namespace backend.Services.UserService;

/// <summary>
/// Phạm vi quản lý của phòng nhân sự. Danh sách vai trò lấy từ DB (Role.HrManageable);
/// <see cref="HrManageableRoles"/> là giá trị mặc định cho các vai trò có sẵn.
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

    public static bool IsHrManageableRole(string? role) => IsManageableRole(role, HrManageableRoles);

    public static bool IsHrManageableUser(IEnumerable<string> roles) => IsManageableUser(roles, HrManageableRoles);

    public static bool IsManageableRole(string? role, IEnumerable<string> manageable) =>
        role != null && manageable.Contains(role.Trim().ToUpperInvariant(), StringComparer.OrdinalIgnoreCase);

    /// <summary>Tài khoản thuộc phạm vi khi có ít nhất một vai trò và mọi vai trò đều nằm trong danh sách.</summary>
    public static bool IsManageableUser(IEnumerable<string> roles, IEnumerable<string> manageable)
    {
        var list = roles.ToList();
        var allowed = manageable.ToHashSet(StringComparer.OrdinalIgnoreCase);
        return list.Count > 0 && list.All(r => allowed.Contains(r));
    }
}
