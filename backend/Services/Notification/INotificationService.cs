using backend.DTOs.Notification;

namespace backend.Services.Notification;

public interface INotificationService
{
    Task<NotificationResponse> CreateAsync(
        CreateNotificationRequest request
    );

    Task<List<NotificationResponse>> GetMyNotificationsAsync(
        int userId
    );

    Task<bool> MarkAsReadAsync(
        int notificationId,
        int userId
    );

    Task<bool> MarkAsUnreadAsync(
        int notificationId,
        int userId
    );

    Task MarkAllAsReadAsync(int userId);

    Task<bool> DeleteAsync(
        int notificationId,
        int userId
    );
}