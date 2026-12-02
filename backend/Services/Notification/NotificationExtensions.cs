using backend.Data;
using backend.DTOs.Notification;
using Microsoft.EntityFrameworkCore;

namespace backend.Services.Notification;

/// <summary>
/// Gửi thông báo tự động từ các luồng nghiệp vụ.
/// Lỗi gửi thông báo không được làm hỏng nghiệp vụ chính nên mọi exception đều bị nuốt.
/// </summary>
public static class NotificationExtensions
{
    public static async Task TryNotifyUserAsync(
        this INotificationService notifications,
        int userId,
        string title,
        string message,
        string type = "GENERAL",
        int? referenceId = null)
    {
        try
        {
            await notifications.CreateAsync(new CreateNotificationRequest
            {
                UserId = userId,
                Title = title,
                Message = message,
                Type = type,
                ReferenceId = referenceId
            });
        }
        catch
        {
            // Bỏ qua: thông báo chỉ là tác vụ phụ.
        }
    }

    public static async Task TryNotifyPatientAsync(
        this INotificationService notifications,
        HospitalDbContext context,
        int patientId,
        string title,
        string message,
        string type = "GENERAL",
        int? referenceId = null)
    {
        var userId = await context.Patients
            .AsNoTracking()
            .Where(x => x.PatientId == patientId)
            .Select(x => (int?)x.UserId)
            .FirstOrDefaultAsync();
        if (userId != null)
            await notifications.TryNotifyUserAsync(userId.Value, title, message, type, referenceId);
    }

    public static async Task TryNotifyDoctorAsync(
        this INotificationService notifications,
        HospitalDbContext context,
        int doctorId,
        string title,
        string message,
        string type = "GENERAL",
        int? referenceId = null)
    {
        var userId = await context.Doctors
            .AsNoTracking()
            .Where(x => x.DoctorId == doctorId)
            .Select(x => (int?)x.UserId)
            .FirstOrDefaultAsync();
        if (userId != null)
            await notifications.TryNotifyUserAsync(userId.Value, title, message, type, referenceId);
    }
}
