using backend.Data;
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

    public async Task<List<HealthArticle>> GetAllAsync()
    {
        return await _context.HealthArticles
            .AsNoTracking()
            .OrderByDescending(x => x.CreatedAt)
            .ToListAsync();
    }

    public async Task<List<HealthArticle>> GetPublishedAsync()
    {
        return await _context.HealthArticles
            .AsNoTracking()
            .Where(x => x.IsPublished)
            .OrderByDescending(x => x.PublishedAt)
            .ToListAsync();
    }

    public async Task<HealthArticle?> GetByIdAsync(int id)
    {
        return await _context.HealthArticles
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.ArticleId == id);
    }

    public async Task<HealthArticle> CreateAsync(HealthArticle article)
    {
        article.CreatedAt = DateTime.Now;
        article.PublishedAt = article.IsPublished
            ? article.PublishedAt ?? DateTime.Now
            : null;

        _context.HealthArticles.Add(article);
        await _context.SaveChangesAsync();

        return article;
    }

    public async Task<bool> UpdateAsync(int id, HealthArticle data)
    {
        var article = await _context.HealthArticles
            .FirstOrDefaultAsync(x => x.ArticleId == id);

        if (article == null)
            return false;

        article.Title = data.Title;
        article.Slug = data.Slug;
        article.Summary = data.Summary;
        article.Content = data.Content;
        article.ThumbnailUrl = data.ThumbnailUrl;
        article.Category = data.Category;
        article.AuthorId = data.AuthorId;
        article.IsPublished = data.IsPublished;
        article.PublishedAt = data.IsPublished
            ? data.PublishedAt ?? article.PublishedAt ?? DateTime.Now
            : null;

        await _context.SaveChangesAsync();

        return true;
    }

    public async Task<bool> DeleteAsync(int id)
    {
        var article = await _context.HealthArticles
            .FirstOrDefaultAsync(x => x.ArticleId == id);

        if (article == null)
            return false;

        _context.HealthArticles.Remove(article);
        await _context.SaveChangesAsync();

        return true;
    }
}