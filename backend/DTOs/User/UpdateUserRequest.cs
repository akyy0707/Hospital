namespace backend.DTOs.User;

public class UpdateUserRequest
{
    public string FullName { get; set; } = string.Empty;

    public string? Phone { get; set; }

    public string? AvatarUrl { get; set; }

    public string? Gender { get; set; }

    public string? Address { get; set; }
}