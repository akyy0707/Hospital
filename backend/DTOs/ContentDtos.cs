using System.ComponentModel.DataAnnotations;

namespace backend.DTOs;

public sealed class NewsRequest
{
    [Required, StringLength(300)]
    public string Title { get; set; } = string.Empty;

    [Required, StringLength(350)]
    public string Slug { get; set; } = string.Empty;

    [StringLength(1000)]
    public string? Summary { get; set; }

    [Required]
    public string Content { get; set; } = string.Empty;

    [StringLength(500)]
    public string? ThumbnailUrl { get; set; }

    [Required, StringLength(100)]
    public string Category { get; set; } = "Tin tức";

    public bool IsPublished { get; set; }
}

public sealed class NewsResponse
{
    public int NewsId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string? Summary { get; set; }
    public string Content { get; set; } = string.Empty;
    public string? ThumbnailUrl { get; set; }
    public string Category { get; set; } = string.Empty;
    public int AuthorId { get; set; }
    public DateTime? PublishedAt { get; set; }
    public bool IsPublished { get; set; }
    public DateTime CreatedAt { get; set; }
}

public sealed class HealthArticleRequest
{
    [Required, StringLength(300)]
    public string Title { get; set; } = string.Empty;

    [Required, StringLength(350)]
    public string Slug { get; set; } = string.Empty;

    [StringLength(1000)]
    public string? Summary { get; set; }

    [Required]
    public string Content { get; set; } = string.Empty;

    [StringLength(500)]
    public string? ThumbnailUrl { get; set; }

    [StringLength(100)]
    public string? Category { get; set; }

    public bool IsPublished { get; set; }
}

public sealed class HealthArticleResponse
{
    public int ArticleId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string? Summary { get; set; }
    public string Content { get; set; } = string.Empty;
    public string? ThumbnailUrl { get; set; }
    public string? Category { get; set; }
    public int AuthorId { get; set; }
    public DateTime? PublishedAt { get; set; }
    public bool IsPublished { get; set; }
    public DateTime CreatedAt { get; set; }
}
