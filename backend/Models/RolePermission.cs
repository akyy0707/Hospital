namespace backend.Models;

/// <summary>Quyền được cấp cho một role. Khóa quyền nằm trong <see cref="backend.Authorization.Permissions"/>.</summary>
public class RolePermission
{
    public int RoleId { get; set; }

    public string Permission { get; set; } = string.Empty;

    public Role Role { get; set; } = null!;
}
