namespace backend.DTOs.User;

public class RoleResponse
{
    public int RoleId { get; set; }

    public string RoleName { get; set; } = string.Empty;

    public string? Description { get; set; }
}