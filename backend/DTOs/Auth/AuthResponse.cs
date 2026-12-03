namespace backend.DTOs.Auth;

public class AuthResponse
{
    public int UserId { get; set; }

    public string Username { get; set; } = string.Empty;

    public string Email { get; set; } = string.Empty;
    /// <summary>Quyền hiện hành (claim permission) để frontend hiển thị menu.</summary>
    public List<string> Permissions { get; set; } = new();

    public string FullName { get; set; } = string.Empty;
    public string? AvatarUrl { get; set; }

    public string Role { get; set; } = string.Empty;

    public string Token { get; set; } = string.Empty;
}