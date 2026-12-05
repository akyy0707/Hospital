using backend.Authorization;
using backend.DTOs.DoctorSchedules;
using backend.Services;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace backend.Controllers;

[ApiController]
[Route("api/[controller]")]
public class DoctorSchedulesController : ControllerBase
{
    private readonly IDoctorScheduleService _service;

    public DoctorSchedulesController(
        IDoctorScheduleService service)
    {
        _service = service;
    }

    [HttpGet]
    [HasPermission(Permissions.DoctorSchedulesManage)]
    public async Task<IActionResult> GetAll()
    {
        return Ok(await _service.GetAllAsync());
    }

    [HttpGet("pending")]
    [HasPermission(Permissions.DoctorSchedulesManage)]
    public async Task<IActionResult> GetPending()
    {
        return Ok(await _service.GetPendingAsync());
    }

    [HttpGet("{id:int}")]
    [HasPermission(Permissions.DoctorSchedulesManage)]
    public async Task<IActionResult> GetById(int id)
    {
        var result = await _service.GetByIdAsync(id);

        if (result == null)
            return NotFound(new
            {
                message = "Schedule not found."
            });

        return Ok(result);
    }

    [HttpGet("doctor/{doctorId:int}")]
    [HasPermission(Permissions.DoctorSchedulesManage)]
    public async Task<IActionResult> GetByDoctor(
        int doctorId)
    {
        return Ok(
            await _service.GetByDoctorIdAsync(doctorId));
    }

    [HttpGet("my")]
    [HasPermission(Permissions.DoctorWorkspace)]
    public async Task<IActionResult> GetMySchedules()
    {
        var userId = GetCurrentUserId();
        if (userId == null)
        {
            return Unauthorized(new { message = "Không xác định được người dùng." });
        }

        return Ok(await _service.GetMySchedulesAsync(userId.Value));
    }

    [HttpPost("my")]
    [HasPermission(Permissions.DoctorWorkspace)]
    public async Task<IActionResult> CreateMySchedule(
        CreateDoctorScheduleDto dto)
    {
        var userId = GetCurrentUserId();
        if (userId == null)
        {
            return Unauthorized(new { message = "Không xác định được người dùng." });
        }

        try
        {
            var result = await _service.CreateMyScheduleAsync(userId.Value, dto);
            if (result == null)
            {
                return NotFound(new { message = "Không tìm thấy hồ sơ bác sĩ." });
            }

            return CreatedAtAction(nameof(GetMySchedules), result);
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }

    [HttpPut("my/{id:int}/cancel")]
    [HasPermission(Permissions.DoctorWorkspace)]
    public async Task<IActionResult> CancelMySchedule(int id)
    {
        var userId = GetCurrentUserId();
        if (userId == null)
        {
            return Unauthorized(new { message = "Không xác định được người dùng." });
        }

        var canceled = await _service.CancelMyScheduleAsync(userId.Value, id);
        return canceled
            ? Ok(new { message = "Đã hủy lịch làm việc." })
            : NotFound(new { message = "Không tìm thấy lịch làm việc." });
    }

    [HttpPut("{id:int}/approve")]
    [HasPermission(Permissions.DoctorSchedulesManage)]
    public async Task<IActionResult> Approve(int id)
    {
        try
        {
            var result = await _service.ApproveAsync(id);
            return result == null
                ? NotFound(new { message = "Không tìm thấy lịch làm việc." })
                : Ok(result);
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }

    [HttpPut("{id:int}/reject")]
    [HasPermission(Permissions.DoctorSchedulesManage)]
    public async Task<IActionResult> Reject(
        int id,
        [FromBody] RejectDoctorScheduleDto dto)
    {
        try
        {
            var result = await _service.RejectAsync(id, dto.Reason);
            return result == null
                ? NotFound(new { message = "Không tìm thấy lịch làm việc." })
                : Ok(result);
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }

    [HttpPut("{id:int}/cancel")]
    [HasPermission(Permissions.DoctorSchedulesManage)]
    public async Task<IActionResult> Cancel(int id)
    {
        var result = await _service.CancelAsync(id);
        return result == null
            ? NotFound(new { message = "Không tìm thấy lịch làm việc." })
            : Ok(result);
    }

    [HttpPost]
    [HasPermission(Permissions.DoctorSchedulesManage)]
    public async Task<IActionResult> Create(
        CreateDoctorScheduleDto dto)
    {
        try
        {
            var result = await _service.CreateAsync(dto);

            return CreatedAtAction(
                nameof(GetById),
                new { id = result.ScheduleId },
                result);
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new
            {
                message = ex.Message
            });
        }
    }

    [HttpPut("{id:int}")]
    [HasPermission(Permissions.DoctorSchedulesManage)]
    public async Task<IActionResult> Update(
        int id,
        UpdateDoctorScheduleDto dto)
    {
        try
        {
            var result =
                await _service.UpdateAsync(id, dto);

            if (result == null)
                return NotFound(new
                {
                    message = "Schedule not found."
                });

            return Ok(result);
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new
            {
                message = ex.Message
            });
        }
    }

    [HttpDelete("{id:int}")]
    [HasPermission(Permissions.DoctorSchedulesManage)]
    public async Task<IActionResult> Delete(int id)
    {
        try
        {
            var deleted =
                await _service.DeleteAsync(id);

            if (!deleted)
                return NotFound(new
                {
                    message = "Schedule not found."
                });

            return NoContent();
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new
            {
                message = ex.Message
            });
        }
    }

    private int? GetCurrentUserId()
    {
        var value = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return int.TryParse(value, out var userId) ? userId : null;
    }
}