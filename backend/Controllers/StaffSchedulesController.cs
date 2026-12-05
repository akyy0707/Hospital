using System.Security.Claims;
using backend.Authorization;
using backend.DTOs.StaffSchedules;
using backend.Services.StaffScheduleService;
using Microsoft.AspNetCore.Mvc;

namespace backend.Controllers;

[ApiController]
[Route("api/staff-schedules")]
public sealed class StaffSchedulesController : ControllerBase
{
    private readonly IStaffScheduleService _service;

    public StaffSchedulesController(IStaffScheduleService service)
    {
        _service = service;
    }

    [HttpGet("my")]
    [HasPermission(Permissions.StaffSchedulesAccess, Permissions.StaffSchedulesManage)]
    public async Task<IActionResult> GetMine(CancellationToken cancellationToken) =>
        UserId is int userId
            ? Ok(await _service.GetMySchedulesAsync(userId, cancellationToken))
            : Unauthorized(new { message = "Không xác định được người dùng." });

    [HttpPost("my")]
    [HasPermission(Permissions.StaffSchedulesAccess, Permissions.StaffSchedulesManage)]
    public async Task<IActionResult> Register(
        [FromBody] CreateStaffShiftRequest request,
        CancellationToken cancellationToken)
    {
        if (UserId is not int userId)
            return Unauthorized(new { message = "Không xác định được người dùng." });
        try
        {
            var schedule = await _service.CreateMyScheduleAsync(userId, request, cancellationToken);
            return schedule == null
                ? Forbid()
                : CreatedAtAction(nameof(GetMine), schedule);
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }

    [HttpPut("my/{id:int}/cancel")]
    [HasPermission(Permissions.StaffSchedulesAccess, Permissions.StaffSchedulesManage)]
    public async Task<IActionResult> CancelMine(int id, CancellationToken cancellationToken)
    {
        if (UserId is not int userId)
            return Unauthorized(new { message = "Không xác định được người dùng." });
        try
        {
            return await _service.CancelMyScheduleAsync(userId, id, cancellationToken)
                ? Ok(new { message = "Đã hủy đăng ký lịch làm việc." })
                : NotFound(new { message = "Không tìm thấy lịch làm việc." });
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }

    [HttpGet]
    [HasPermission(Permissions.StaffSchedulesManage)]
    public async Task<IActionResult> GetAll(CancellationToken cancellationToken) =>
        Ok(await _service.GetAllAsync(cancellationToken));

    [HttpGet("assignees")]
    [HasPermission(Permissions.StaffSchedulesManage)]
    public async Task<IActionResult> GetAssignees(CancellationToken cancellationToken) =>
        Ok(await _service.GetAssigneesAsync(cancellationToken));

    [HttpPost]
    [HasPermission(Permissions.StaffSchedulesManage)]
    public async Task<IActionResult> Assign(
        [FromBody] CreateStaffShiftAssignmentRequest request,
        CancellationToken cancellationToken)
    {
        try
        {
            var schedule = await _service.CreateAssignmentAsync(request, cancellationToken);
            return CreatedAtAction(nameof(GetAll), schedule);
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }

    [HttpPut("{id:int}")]
    [HasPermission(Permissions.StaffSchedulesManage)]
    public async Task<IActionResult> Update(
        int id,
        [FromBody] UpdateStaffShiftRequest request,
        CancellationToken cancellationToken)
    {
        try
        {
            var schedule = await _service.UpdateAsync(id, request, cancellationToken);
            return schedule == null
                ? NotFound(new { message = "Không tìm thấy lịch làm việc." })
                : Ok(schedule);
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }

    [HttpPut("{id:int}/approve")]
    [HasPermission(Permissions.StaffSchedulesManage)]
    public async Task<IActionResult> Approve(
        int id,
        [FromBody] ApproveStaffShiftRequest request,
        CancellationToken cancellationToken)
    {
        try
        {
            var schedule = await _service.ApproveAsync(id, request, cancellationToken);
            return schedule == null
                ? NotFound(new { message = "Không tìm thấy lịch làm việc." })
                : Ok(schedule);
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }

    [HttpPut("{id:int}/reject")]
    [HasPermission(Permissions.StaffSchedulesManage)]
    public async Task<IActionResult> Reject(
        int id,
        [FromBody] RejectStaffShiftRequest request,
        CancellationToken cancellationToken)
    {
        try
        {
            var schedule = await _service.RejectAsync(id, request.Reason, cancellationToken);
            return schedule == null
                ? NotFound(new { message = "Không tìm thấy lịch làm việc." })
                : Ok(schedule);
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }

    [HttpDelete("{id:int}")]
    [HasPermission(Permissions.StaffSchedulesManage)]
    public async Task<IActionResult> Delete(int id, CancellationToken cancellationToken) =>
        await _service.DeleteAsync(id, cancellationToken)
            ? NoContent()
            : NotFound(new { message = "Không tìm thấy lịch làm việc." });

    private int? UserId =>
        int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var userId) ? userId : null;
}
