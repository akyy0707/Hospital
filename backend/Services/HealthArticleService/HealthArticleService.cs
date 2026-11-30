using backend.Data;
using backend.DTOs;
using backend.Models;
using Microsoft.EntityFrameworkCore;

namespace backend.Services.HealthArticleService;

public class HealthArticleService
{
    private readonly HospitalDbContext _context;

    public HealthArticleService(HospitalDbContext context)
    {
        _context = context;
    }

    public async Task<List<HealthArticleResponse>> GetAllAsync()
    {
        return await _context.HealthArticles
            .AsNoTracking()
            .OrderByDescending(x => x.CreatedAt)
            .Select(ToResponse())
            .ToListAsync();
    }

    public async Task<List<HealthArticleResponse>> GetPublishedAsync()
    {
        return await _context.HealthArticles
            .AsNoTracking()
            .Where(x => x.IsPublished)
            .OrderByDescending(x => x.PublishedAt)
            .Select(ToResponse())
            .ToListAsync();
    }

    public async Task<HealthArticleResponse?> GetByIdAsync(int id, bool includeDrafts)
    {
        var query = _context.HealthArticles.AsNoTracking().Where(x => x.ArticleId == id);
        if (!includeDrafts)
        {
            query = query.Where(x => x.IsPublished);
        }

        return await query.Select(ToResponse()).FirstOrDefaultAsync();
    }

    public async Task<HealthArticleResponse> CreateAsync(
        HealthArticleRequest request,
        int authorId)
    {
        Validate(request);
        var article = new HealthArticle
        {
            Title = request.Title.Trim(),
            Slug = request.Slug.Trim(),
            Summary = NormalizeOptional(request.Summary),
            Content = request.Content.Trim(),
            ThumbnailUrl = NormalizeOptional(request.ThumbnailUrl),
            Category = NormalizeOptional(request.Category),
            AuthorId = authorId,
            IsPublished = request.IsPublished,
            CreatedAt = DateTime.UtcNow,
            PublishedAt = request.IsPublished ? DateTime.UtcNow : null
        };

        _context.HealthArticles.Add(article);
        await _context.SaveChangesAsync();
        return ToResponse(article);
    }

    public async Task<HealthArticleResponse?> UpdateAsync(
        int id,
        HealthArticleRequest request)
    {
        Validate(request);
        var article = await _context.HealthArticles
            .FirstOrDefaultAsync(x => x.ArticleId == id);
        if (article == null)
        {
            return null;
        }

        var wasPublished = article.IsPublished;
        article.Title = request.Title.Trim();
        article.Slug = request.Slug.Trim();
        article.Summary = NormalizeOptional(request.Summary);
        article.Content = request.Content.Trim();
        article.ThumbnailUrl = NormalizeOptional(request.ThumbnailUrl);
        article.Category = NormalizeOptional(request.Category);
        article.IsPublished = request.IsPublished;
        article.PublishedAt = request.IsPublished
            ? wasPublished ? article.PublishedAt ?? DateTime.UtcNow : DateTime.UtcNow
            : null;

        await _context.SaveChangesAsync();
        return ToResponse(article);
    }

    public async Task<bool> DeleteAsync(int id)
    {
        var article = await _context.HealthArticles
            .FirstOrDefaultAsync(x => x.ArticleId == id);
        if (article == null)
        {
            return false;
        }

        _context.HealthArticles.Remove(article);
        await _context.SaveChangesAsync();
        return true;
    }

    private static void Validate(HealthArticleRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Title) ||
            string.IsNullOrWhiteSpace(request.Slug) ||
            string.IsNullOrWhiteSpace(request.Content))
        {
            throw new ArgumentException("Tiêu đề, slug và nội dung là bắt buộc.");
        }
    }

    private static string? NormalizeOptional(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private static System.Linq.Expressions.Expression<Func<HealthArticle, HealthArticleResponse>> ToResponse()
    {
        return x => new HealthArticleResponse
        {
            ArticleId = x.ArticleId,
            Title = x.Title,
            Slug = x.Slug,
            Summary = x.Summary,
            Content = x.Content,
            ThumbnailUrl = x.ThumbnailUrl,
            Category = x.Category,
            AuthorId = x.AuthorId,
            PublishedAt = x.PublishedAt,
            IsPublished = x.IsPublished,
            CreatedAt = x.CreatedAt
        };
    }

    private static HealthArticleResponse ToResponse(HealthArticle article)
    {
        return new HealthArticleResponse
        {
            ArticleId = article.ArticleId,
            Title = article.Title,
            Slug = article.Slug,
            Summary = article.Summary,
            Content = article.Content,
            ThumbnailUrl = article.ThumbnailUrl,
            Category = article.Category,
            AuthorId = article.AuthorId,
            PublishedAt = article.PublishedAt,
            IsPublished = article.IsPublished,
            CreatedAt = article.CreatedAt
        };
    }
}
