namespace backend.Models;

public class News
{
    public int NewsId { get; set; }

    public string Title { get; set; } = string.Empty;

    public string Slug { get; set; } = string.Empty;

    public string? Summary { get; set; }

    public string Content { get; set; } = string.Empty;

    public string? ThumbnailUrl { get; set; }
    
    public string Category { get; set; } = "Tin tức";

    public int AuthorId { get; set; }

    public DateTime? PublishedAt { get; set; }

    public bool IsPublished { get; set; } = false;

    public DateTime CreatedAt { get; set; } = DateTime.Now;

    // Navigation
    public User Author { get; set; } = null!;
}