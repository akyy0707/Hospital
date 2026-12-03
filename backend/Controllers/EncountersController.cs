using backend.Authorization;
using System.Security.Claims;
using backend.DTOs;
using backend.Services.EncounterService;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace backend.Controllers;

[ApiController]
[Route("api/encounters")]
[Authorize]
public class EncountersController : ControllerBase
{
    private readonly IEncounterService _encounterService;

    public EncountersController(IEncounterService encounterService)
    {
        _encounterService = encounterService;
    }

    [HttpGet("my")]
    [HasPermission(Permissions.DoctorWorkspace)]
    [ProducesResponseType<IReadOnlyList<EncounterDetailsResponse>>(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetMyOpen()
    {
        var userId = GetCurrentUserId();
        if (userId == null)
        {
            return Unauthorized();
        }

        return Ok(await _encounterService.GetMyOpenAsync(userId.Value));
    }

    [HttpPost("appointments/{appointmentId:int}/qr")]
    [HasPermission(Permissions.PatientPortal)]
    public async Task<IActionResult> IssueQr(int appointmentId)
    {
        var userId = GetCurrentUserId();
        if (userId == null)
        {
            return Unauthorized();
        }

        try
        {
            var result = await _encounterService.IssueQrAsync(userId.Value, appointmentId);
            if (result == null)
            {
                return NotFound(new { message = "Không tìm thấy lịch khám thuộc về bạn." });
            }

            return Ok(result);
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }

    [HttpPost("qr/resolve")]
    [HasPermission(Permissions.DoctorWorkspace)]
    public async Task<IActionResult> ResolveQr(
        [FromBody] ResolveEncounterQrRequest request)
    {
        var userId = GetCurrentUserId();
        if (userId == null)
        {
            return Unauthorized();
        }

        var result = await _encounterService.ResolveQrAsync(userId.Value, request.Token);
        if (result == null)
        {
            return Forbid();
        }

        return Ok(result);
    }

    [HttpGet("{encounterId:int}")]
    [HasPermission(Permissions.DoctorWorkspace, Permissions.PatientPortal)]
    [ProducesResponseType<EncounterDetailsResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetById(int encounterId)
    {
        var userId = GetCurrentUserId();
        if (userId == null)
        {
            return Unauthorized();
        }

        var result = await _encounterService.GetByIdAsync(userId.Value, encounterId);
        return result == null
            ? NotFound(new { message = "Không tìm thấy lượt khám hoặc bạn không có quyền truy cập." })
            : Ok(result);
    }

    [HttpGet("queue")]
    [HasPermission(Permissions.EncountersQueue)]
    public async Task<IActionResult> GetQueue()
        => Ok(await _encounterService.GetQueueAsync());

    [HttpPost("appointments/{appointmentId:int}/check-in")]
    [HasPermission(Permissions.EncountersCheckIn)]
    public async Task<IActionResult> CheckInAtDesk(int appointmentId)
    {
        var userId = GetCurrentUserId();
        if (userId == null)
        {
            return Unauthorized();
        }

        try
        {
            var result = await _encounterService.CheckInByStaffAsync(userId.Value, appointmentId);
            return result == null
                ? NotFound(new { message = "Không tìm thấy lịch hẹn." })
                : Ok(result);
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }

    [HttpPost("{encounterId:int}/close")]
    [HasPermission(Permissions.DoctorWorkspace)]
    [ProducesResponseType<EncounterDetailsResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Close(int encounterId)
    {
        var userId = GetCurrentUserId();
        if (userId == null)
        {
            return Unauthorized();
        }

        try
        {
            var result = await _encounterService.CloseAsync(userId.Value, encounterId);
            return Ok(result);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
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
    [HttpPost("{encounterId:int}/referrals")]
    [HasPermission(Permissions.DoctorWorkspace)]
    [ProducesResponseType<EncounterReferralResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> CreateReferral(
        int encounterId,
        [FromBody] CreateEncounterReferralRequest request)
    {
        var userId = GetCurrentUserId();
        if (userId == null)
        {
            return Unauthorized();
        }

        try
        {
            var result = await _encounterService.CreateReferralAsync(
                userId.Value,
                encounterId,
                request);
            return Ok(result);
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

    private int? GetCurrentUserId()
    {
        var claim = User.FindFirst(ClaimTypes.NameIdentifier);
        return claim != null && int.TryParse(claim.Value, out var userId)
            ? userId
            : null;
    }
}
