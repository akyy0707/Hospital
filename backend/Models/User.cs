namespace backend.Models;

public class User
{
    public int UserId { get; set; }

    public string Username { get; set; } = string.Empty;

    public string Email { get; set; } = string.Empty;

    public string PasswordHash { get; set; } = string.Empty;

    public string FullName { get; set; } = string.Empty;

    public string? Phone { get; set; }

    public string? AvatarUrl { get; set; }

    public string? Gender { get; set; }

    public DateTime? DateOfBirth { get; set; }

    public string? Address { get; set; }

    public bool IsActive { get; set; } = true;

    public DateTime CreatedAt { get; set; } = DateTime.Now;

    public DateTime? UpdatedAt { get; set; }

    // Relationships
    public ICollection<UserRole> UserRoles { get; set; }
        = new List<UserRole>();

    public Patient? Patient { get; set; }

    public Doctor? Doctor { get; set; }

    public ICollection<Notification> Notifications { get; set; }
        = new List<Notification>();

    public ICollection<News> News { get; set; }
        = new List<News>();

    public ICollection<HealthArticle> HealthArticles { get; set; }
        = new List<HealthArticle>();
}