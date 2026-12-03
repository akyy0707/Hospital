using backend.Authorization;
using System.Security.Claims;
using backend.DTOs.Notification;
using backend.Services.Notification;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace backend.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class NotificationController : ControllerBase
{
    private readonly INotificationService _notificationService;

    public NotificationController(
        INotificationService notificationService)
    {
        _notificationService = notificationService;
    }


    // =====================================================
    // GET MY NOTIFICATIONS
    // =====================================================

    [HttpGet("me")]
    public async Task<IActionResult> GetMyNotifications()
    {
        var userId = GetCurrentUserId();

        if (userId == null)
            return Unauthorized();

        var notifications =
            await _notificationService
                .GetMyNotificationsAsync(userId.Value);

        return Ok(notifications);
    }


    // =====================================================
    // CREATE NOTIFICATION
    // ADMIN
    // =====================================================

    [HttpPost]
    [HasPermission(Permissions.NotificationsSend)]
    public async Task<IActionResult> Create(
        CreateNotificationRequest request)
    {
        try
        {
            var notification =
                await _notificationService
                    .CreateAsync(request);

            return Ok(new
            {
                message =
                    "Tạo thông báo thành công.",

                data = notification
            });
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new
            {
                message = ex.Message
            });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }


    // =====================================================
    // MARK AS READ
    // =====================================================

    [HttpPut("{notificationId:int}/read")]
    [Authorize]
    public async Task<IActionResult> MarkAsRead(
        int notificationId)
    {
        var userId = GetCurrentUserId();

        if (userId == null)
            return Unauthorized();

        var result =
            await _notificationService
                .MarkAsReadAsync(
                    notificationId,
                    userId.Value
                );

        if (!result)
        {
            return NotFound(new
            {
                message =
                    "Không tìm thấy thông báo."
            });
        }

        return Ok(new
        {
            message =
                "Đã đánh dấu thông báo là đã đọc."
        });
    }


    // =====================================================
    // MARK AS UNREAD
    // =====================================================

    [HttpPut("{notificationId:int}/unread")]
    [Authorize]
    public async Task<IActionResult> MarkAsUnread(
        int notificationId)
    {
        var userId = GetCurrentUserId();

        if (userId == null)
            return Unauthorized();

        var result =
            await _notificationService
                .MarkAsUnreadAsync(
                    notificationId,
                    userId.Value
                );

        if (!result)
        {
            return NotFound(new
            {
                message =
                    "Không tìm thấy thông báo."
            });
        }

        return Ok(new
        {
            message =
                "Đã đánh dấu thông báo là chưa đọc."
        });
    }

    [HttpPut("read-all")]
    public async Task<IActionResult> MarkAllAsRead()
    {
        var userId = GetCurrentUserId();
        if (userId == null)
            return Unauthorized();

        await _notificationService.MarkAllAsReadAsync(userId.Value);
        return Ok(new { message = "Đã đánh dấu tất cả thông báo là đã đọc." });
    }


    // =====================================================
    // DELETE
    // =====================================================

    [HttpDelete("{notificationId:int}")]
    [Authorize]
    public async Task<IActionResult> Delete(
        int notificationId)
    {
        var userId = GetCurrentUserId();

        if (userId == null)
            return Unauthorized();

        var result =
            await _notificationService
                .DeleteAsync(
                    notificationId,
                    userId.Value
                );

        if (!result)
        {
            return NotFound(new
            {
                message =
                    "Không tìm thấy thông báo."
            });
        }

        return Ok(new
        {
            message =
                "Xóa thông báo thành công."
        });
    }


    // =====================================================
    // GET USER ID FROM JWT
    // =====================================================

    private int? GetCurrentUserId()
    {
        var userIdString =
            User.FindFirst(
                ClaimTypes.NameIdentifier
            )?.Value;

        if (int.TryParse(
            userIdString,
            out var userId))
        {
            return userId;
        }

        return null;
    }
}