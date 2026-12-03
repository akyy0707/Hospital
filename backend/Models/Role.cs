namespace backend.Models;

public class Role
{
    public int RoleId { get; set; }

    public string RoleName { get; set; } = string.Empty;

    public string? Description { get; set; }

    /// <summary>Role có sẵn của hệ thống: không đổi tên, không xóa.</summary>
    public bool IsSystem { get; set; }

    /// <summary>Phòng nhân sự được tạo tài khoản và gán role này.</summary>
    public bool HrManageable { get; set; }

    /// <summary>Đã ghi quyền mặc định lần đầu; sau đó admin tự quản lý.</summary>
    public bool PermissionsSeeded { get; set; }

    // Navigation
    public ICollection<UserRole> UserRoles { get; set; }
        = new List<UserRole>();

    public ICollection<RolePermission> RolePermissions { get; set; }
        = new List<RolePermission>();
}
