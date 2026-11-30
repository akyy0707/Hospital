using backend.Data;
using backend.DTOs;
using backend.Models;
using Microsoft.EntityFrameworkCore;

namespace backend.Services.NewsService;

public class NewsService
{
    private readonly HospitalDbContext _context;

    public NewsService(HospitalDbContext context)
    {
        _context = context;
    }

    public async Task<List<NewsResponse>> GetAllAsync()
    {
        return await _context.News
            .AsNoTracking()
            .OrderByDescending(x => x.CreatedAt)
            .Select(ToResponse())
            .ToListAsync();
    }

    public async Task<List<NewsResponse>> GetPublishedAsync()
    {
        return await _context.News
            .AsNoTracking()
            .Where(x => x.IsPublished)
            .OrderByDescending(x => x.PublishedAt)
            .Select(ToResponse())
            .ToListAsync();
    }

    public async Task<NewsResponse?> GetByIdAsync(int id, bool includeDrafts)
    {
        var query = _context.News.AsNoTracking().Where(x => x.NewsId == id);
        if (!includeDrafts)
        {
            query = query.Where(x => x.IsPublished);
        }

        return await query.Select(ToResponse()).FirstOrDefaultAsync();
    }

    public async Task<NewsResponse> CreateAsync(NewsRequest request, int authorId)
    {
        Validate(request);
        var news = new News
        {
            Title = request.Title.Trim(),
            Slug = request.Slug.Trim(),
            Summary = NormalizeOptional(request.Summary),
            Content = request.Content.Trim(),
            ThumbnailUrl = NormalizeOptional(request.ThumbnailUrl),
            Category = request.Category.Trim(),
            AuthorId = authorId,
            IsPublished = request.IsPublished,
            CreatedAt = DateTime.UtcNow,
            PublishedAt = request.IsPublished ? DateTime.UtcNow : null
        };

        _context.News.Add(news);
        await _context.SaveChangesAsync();
        return ToResponse(news);
    }

    public async Task<NewsResponse?> UpdateAsync(int id, NewsRequest request)
    {
        Validate(request);
        var news = await _context.News.FirstOrDefaultAsync(x => x.NewsId == id);
        if (news == null)
        {
            return null;
        }

        var wasPublished = news.IsPublished;
        news.Title = request.Title.Trim();
        news.Slug = request.Slug.Trim();
        news.Summary = NormalizeOptional(request.Summary);
        news.Content = request.Content.Trim();
        news.ThumbnailUrl = NormalizeOptional(request.ThumbnailUrl);
        news.Category = request.Category.Trim();
        news.IsPublished = request.IsPublished;
        news.PublishedAt = request.IsPublished
            ? wasPublished ? news.PublishedAt ?? DateTime.UtcNow : DateTime.UtcNow
            : null;

        await _context.SaveChangesAsync();
        return ToResponse(news);
    }

    public async Task<bool> DeleteAsync(int id)
    {
        var news = await _context.News.FirstOrDefaultAsync(x => x.NewsId == id);
        if (news == null)
        {
            return false;
        }

        _context.News.Remove(news);
        await _context.SaveChangesAsync();
        return true;
    }

    private static void Validate(NewsRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Title) ||
            string.IsNullOrWhiteSpace(request.Slug) ||
            string.IsNullOrWhiteSpace(request.Content) ||
            string.IsNullOrWhiteSpace(request.Category))
        {
            throw new ArgumentException("Tiêu đề, slug, danh mục và nội dung là bắt buộc.");
        }
    }

    private static string? NormalizeOptional(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private static System.Linq.Expressions.Expression<Func<News, NewsResponse>> ToResponse()
    {
        return x => new NewsResponse
        {
            NewsId = x.NewsId,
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

    private static NewsResponse ToResponse(News news)
    {
        return new NewsResponse
        {
            NewsId = news.NewsId,
            Title = news.Title,
            Slug = news.Slug,
            Summary = news.Summary,
            Content = news.Content,
            ThumbnailUrl = news.ThumbnailUrl,
            Category = news.Category,
            AuthorId = news.AuthorId,
            PublishedAt = news.PublishedAt,
            IsPublished = news.IsPublished,
            CreatedAt = news.CreatedAt
        };
    }
}
