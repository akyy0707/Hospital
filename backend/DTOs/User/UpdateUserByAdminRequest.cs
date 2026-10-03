namespace backend.DTOs.User;

public class UpdateUserByAdminRequest
{
    public string Username { get; set; } = string.Empty;

    public string Email { get; set; } = string.Empty;

    public string FullName { get; set; } = string.Empty;

    public string? Phone { get; set; }

    public string? Gender { get; set; }

    public string? Address { get; set; }

    public string Role { get; set; } = "PATIENT";

    public string? Password { get; set; }

    public bool IsActive { get; set; } = true;
}