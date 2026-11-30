using System.Security.Claims;
using backend.DTOs.ServiceOrders;
using backend.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using backend.Data;

namespace backend.Controllers;

[ApiController]
[Route("api/service-orders")]
[Authorize]
public sealed class ServiceOrdersController : ControllerBase
{
    private readonly ServiceOrderService _service;
    private readonly HospitalDbContext _context;

    public ServiceOrdersController(ServiceOrderService service, HospitalDbContext context)
    {
        _service = service;
        _context = context;
    }

    [HttpPost]
    [Authorize(Roles = "DOCTOR")]
    public async Task<IActionResult> Create([FromBody] CreateServiceOrderRequest request)
    {
        var userId = GetCurrentUserId();
        if (userId == null)
        {
            return Unauthorized();
        }

        try
        {
            var items = await _service.CreateAsync(userId.Value, request);
            return CreatedAtAction(
                nameof(GetByEncounter),
                new { encounterId = request.EncounterId },
                items);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
        catch (UnauthorizedAccessException)
        {
            return Forbid();
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }

    [HttpGet("queue")]
    [Authorize(Roles = "ADMIN,DOCTOR")]
    public async Task<IActionResult> GetQueue([FromQuery] string? type)
    {
        var doctorId = User.IsInRole("ADMIN") ? null : await GetCurrentDoctorIdAsync();
        if (!User.IsInRole("ADMIN") && doctorId == null)
        {
            return Forbid();
        }

        try
        {
            return Ok(await _service.GetQueueAsync(type, doctorId));
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpGet("encounters/{encounterId:int}")]
    [Authorize(Roles = "ADMIN,DOCTOR,PATIENT")]
    public async Task<IActionResult> GetByEncounter(int encounterId)
    {
        var userId = GetCurrentUserId();
        if (userId == null)
        {
            return Unauthorized();
        }

        var items = await _service.GetByEncounterAsync(
            encounterId,
            userId.Value,
            User.IsInRole("ADMIN"));

        return items == null
            ? NotFound(new { message = "Không tìm thấy lượt khám hoặc bạn không có quyền truy cập." })
            : Ok(items);
    }

    [HttpPost("items/{itemId:int}/start")]
    [Authorize(Roles = "ADMIN,DOCTOR")]
    public async Task<IActionResult> Start(int itemId)
    {
        try
        {
            var result = await _service.StartAsync(itemId, await GetCurrentDoctorIdAsync());
            return result == null ? NotFound() : Ok(result);
        }
        catch (UnauthorizedAccessException)
        {
            return Forbid();
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }

    [HttpPost("items/{itemId:int}/cancel")]
    [Authorize(Roles = "ADMIN,DOCTOR")]
    public async Task<IActionResult> Cancel(int itemId)
    {
        try
        {
            var result = await _service.CancelAsync(itemId, await GetCurrentDoctorIdAsync());
            return result == null ? NotFound() : Ok(result);
        }
        catch (UnauthorizedAccessException)
        {
            return Forbid();
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }

    [HttpPost("items/{itemId:int}/lab-result")]
    [Authorize(Roles = "ADMIN,DOCTOR")]
    public async Task<IActionResult> EnterLabResult(
        int itemId,
        [FromBody] CreateLabOrderResultRequest request)
    {
        try
        {
            var result = await _service.CreateLabResultAsync(
                itemId,
                await GetCurrentDoctorIdAsync(),
                request);
            return result == null ? NotFound() : Ok(result);
        }
        catch (UnauthorizedAccessException)
        {
            return Forbid();
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
        catch (DbUpdateException)
        {
            return Conflict(new { message = "Kết quả của order đã được nhập." });
        }
    }

    [HttpPost("items/{itemId:int}/imaging-result")]
    [Authorize(Roles = "ADMIN,DOCTOR")]
    public async Task<IActionResult> EnterImagingResult(
        int itemId,
        [FromBody] CreateImagingOrderResultRequest request)
    {
        try
        {
            var result = await _service.CreateImagingResultAsync(
                itemId,
                await GetCurrentDoctorIdAsync(),
                request);
            return result == null ? NotFound() : Ok(result);
        }
        catch (UnauthorizedAccessException)
        {
            return Forbid();
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
        catch (DbUpdateException)
        {
            return Conflict(new { message = "Kết quả của order đã được nhập." });
        }
    }

    private async Task<int?> GetCurrentDoctorIdAsync()
    {
        var userId = GetCurrentUserId();
        return userId == null
            ? null
            : await _context.Doctors
                .AsNoTracking()
                .Where(x => x.UserId == userId.Value && x.IsActive)
                .Select(x => (int?)x.DoctorId)
                .FirstOrDefaultAsync();
    }

    private int? GetCurrentUserId()
    {
        var claim = User.FindFirst(ClaimTypes.NameIdentifier);
        return claim != null && int.TryParse(claim.Value, out var userId)
            ? userId
            : null;
    }
}
