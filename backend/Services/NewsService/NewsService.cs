using backend.Data;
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

    public async Task<List<News>> GetAllAsync()
    {
        return await _context.News
            .AsNoTracking()
            .OrderByDescending(x => x.CreatedAt)
            .ToListAsync();
    }

    public async Task<List<News>> GetPublishedAsync()
    {
        return await _context.News
            .AsNoTracking()
            .Where(x => x.IsPublished)
            .OrderByDescending(x => x.PublishedAt)
            .ToListAsync();
    }

    public async Task<News?> GetByIdAsync(int id)
    {
        return await _context.News
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.NewsId == id);
    }

    public async Task<News> CreateAsync(News news)
    {
        news.CreatedAt = DateTime.Now;
        news.PublishedAt = news.IsPublished
            ? news.PublishedAt ?? DateTime.Now
            : null;

        _context.News.Add(news);
        await _context.SaveChangesAsync();

        return news;
    }

    public async Task<bool> UpdateAsync(int id, News data)
    {
        var news = await _context.News
            .FirstOrDefaultAsync(x => x.NewsId == id);

        if (news == null)
            return false;

        news.Title = data.Title;
        news.Slug = data.Slug;
        news.Summary = data.Summary;
        news.Content = data.Content;
        news.ThumbnailUrl = data.ThumbnailUrl;
        news.AuthorId = data.AuthorId;
        news.IsPublished = data.IsPublished;
        news.PublishedAt = data.IsPublished
            ? data.PublishedAt ?? news.PublishedAt ?? DateTime.Now
            : null;

        await _context.SaveChangesAsync();

        return true;
    }

    public async Task<bool> DeleteAsync(int id)
    {
        var news = await _context.News
            .FirstOrDefaultAsync(x => x.NewsId == id);

        if (news == null)
            return false;

        _context.News.Remove(news);
        await _context.SaveChangesAsync();

        return true;
    }
}