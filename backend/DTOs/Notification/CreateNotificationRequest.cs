namespace backend.DTOs.Notification;

public class CreateNotificationRequest
{
    public int UserId { get; set; }

    public string Title { get; set; } = string.Empty;

    public string Message { get; set; } = string.Empty;

    public string Type { get; set; } = "GENERAL";

    public int? ReferenceId { get; set; }
}