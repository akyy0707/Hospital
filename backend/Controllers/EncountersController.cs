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

    [HttpPost("appointments/{appointmentId:int}/qr")]
    [Authorize(Roles = "PATIENT")]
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
    [Authorize(Roles = "DOCTOR")]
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

    private int? GetCurrentUserId()
    {
        var claim = User.FindFirst(ClaimTypes.NameIdentifier);
        return claim != null && int.TryParse(claim.Value, out var userId)
            ? userId
            : null;
    }
}
