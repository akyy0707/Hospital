using backend.Data;
using backend.DTOs.Notification;
using backend.Hubs;
using backend.Models;

using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;

namespace backend.Services.Notification;

public class NotificationService : INotificationService
{
    public static readonly string[] SupportedTypes =
    [
        "GENERAL",
        "APPOINTMENT",
        "BILLING",
        "PRESCRIPTION",
        "SYSTEM"
    ];

    private readonly HospitalDbContext _context;
    private readonly IHubContext<NotificationHub> _hubContext;

    public NotificationService(
        HospitalDbContext context,
        IHubContext<NotificationHub> hubContext)
    {
        _context = context;
        _hubContext = hubContext;
    }


    // =====================================================
    // CREATE NOTIFICATION
    // =====================================================

    public async Task<NotificationResponse> CreateAsync(
        CreateNotificationRequest request)
    {
        if (request.UserId <= 0)
            throw new InvalidOperationException("Người nhận không hợp lệ.");
        if (string.IsNullOrWhiteSpace(request.Title) || request.Title.Trim().Length > 200)
            throw new InvalidOperationException("Tiêu đề bắt buộc và tối đa 200 ký tự.");
        if (string.IsNullOrWhiteSpace(request.Message) || request.Message.Trim().Length > 1000)
            throw new InvalidOperationException("Nội dung bắt buộc và tối đa 1000 ký tự.");

        var type = string.IsNullOrWhiteSpace(request.Type)
            ? "GENERAL"
            : request.Type.Trim().ToUpperInvariant();
        if (!SupportedTypes.Contains(type, StringComparer.Ordinal))
            throw new InvalidOperationException("Loại thông báo không hợp lệ.");

        var userExists = await _context.Users.AnyAsync(x => x.UserId == request.UserId);
        if (!userExists)
            throw new KeyNotFoundException("Không tìm thấy người dùng.");

        var notification = new Models.Notification
        {
            UserId = request.UserId,
            Title = request.Title.Trim(),
            Message = request.Message.Trim(),
            Type = type,
            ReferenceId = request.ReferenceId,
            IsRead = false,
            CreatedAt = DateTime.UtcNow
        };

        _context.Notifications.Add(notification);

        await _context.SaveChangesAsync();


        var response = new NotificationResponse
        {
            NotificationId =
                notification.NotificationId,

            UserId =
                notification.UserId,

            Title =
                notification.Title,

            Message =
                notification.Message,

            Type = notification.Type ?? "GENERAL",

            ReferenceId = notification.ReferenceId,

            IsRead =
                notification.IsRead,

            CreatedAt =
                notification.CreatedAt
        };


        // =================================================
        // SEND REALTIME NOTIFICATION
        // =================================================

        await _hubContext
            .Clients
            .Group($"User_{request.UserId}")
            .SendAsync(
                "ReceiveNotification",
                response
            );


        return response;
    }


    // =====================================================
    // GET MY NOTIFICATIONS
    // =====================================================

    public async Task<List<NotificationResponse>>
        GetMyNotificationsAsync(int userId)
    {
        var notifications =
            await _context.Notifications
                .Where(x => x.UserId == userId)
                .OrderByDescending(x => x.CreatedAt)
                .Select(x => new NotificationResponse
                {
                    NotificationId =
                        x.NotificationId,

                    UserId =
                        x.UserId,

                    Title =
                        x.Title,

                    Message =
                        x.Message,

                    Type = x.Type ?? "GENERAL",

                    ReferenceId = x.ReferenceId,

                    IsRead =
                        x.IsRead,

                    CreatedAt =
                        x.CreatedAt
                })
                .ToListAsync();

        return notifications;
    }


    // =====================================================
    // MARK AS READ
    // =====================================================

    public async Task<bool> MarkAsReadAsync(
        int notificationId,
        int userId)
    {
        var notification =
            await _context.Notifications
                .FirstOrDefaultAsync(x =>
                    x.NotificationId == notificationId &&
                    x.UserId == userId
                );

        if (notification == null)
            return false;

        notification.IsRead = true;

        await _context.SaveChangesAsync();

        return true;
    }


    // =====================================================
    // MARK AS UNREAD
    // =====================================================

    public async Task<bool> MarkAsUnreadAsync(
        int notificationId,
        int userId)
    {
        var notification =
            await _context.Notifications
                .FirstOrDefaultAsync(x =>
                    x.NotificationId == notificationId &&
                    x.UserId == userId
                );

        if (notification == null)
            return false;

        notification.IsRead = false;

        await _context.SaveChangesAsync();

        return true;
    }

    public async Task MarkAllAsReadAsync(int userId)
    {
        await _context.Notifications
            .Where(x => x.UserId == userId && !x.IsRead)
            .ExecuteUpdateAsync(update => update.SetProperty(x => x.IsRead, true));
    }


    // =====================================================
    // DELETE
    // =====================================================

    public async Task<bool> DeleteAsync(
        int notificationId,
        int userId)
    {
        var notification =
            await _context.Notifications
                .FirstOrDefaultAsync(x =>
                    x.NotificationId == notificationId &&
                    x.UserId == userId
                );

        if (notification == null)
            return false;

        _context.Notifications.Remove(notification);

        await _context.SaveChangesAsync();

        return true;
    }
}