using backend.Authorization;
using System.Security.Claims;
using backend.DTOs.Patient;
using backend.Services.PatientService;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace backend.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class PatientsController : ControllerBase
{
    private readonly IPatientService _patientService;

    private readonly backend.Services.ClinicalAccessService _access;
    private readonly PatientEncounterService _encounters;

    public PatientsController(
        IPatientService patientService,
        backend.Services.ClinicalAccessService access,
        PatientEncounterService encounters)
    {
        _patientService = patientService;
        _access = access;
        _encounters = encounters;
    }

    // =========================================================
    // GET: api/patients/me
    // Lấy thông tin hồ sơ của bệnh nhân đang đăng nhập
    // =========================================================
    [HttpGet("me")]
    public async Task<IActionResult> GetMyProfile()
    {
        var userId = GetCurrentUserId();

        if (userId == null)
        {
            return Unauthorized(new
            {
                message = "Không xác định được người dùng."
            });
        }

        var patient = await _patientService
            .GetMyProfileAsync(userId.Value);

        if (patient == null)
        {
            return NotFound(new
            {
                message = "Không tìm thấy hồ sơ bệnh nhân."
            });
        }

        return Ok(patient);
    }

    // =========================================================
    // PUT: api/patients/me
    // Cập nhật thông tin hồ sơ bệnh nhân
    // =========================================================
    [HttpPut("me")]
    public async Task<IActionResult> UpdateMyProfile(
        [FromBody] UpdatePatientProfileDto dto)
    {
        var userId = GetCurrentUserId();

        if (userId == null)
        {
            return Unauthorized(new
            {
                message = "Không xác định được người dùng."
            });
        }

        var patient = await _patientService
            .UpdateMyProfileAsync(userId.Value, dto);

        if (patient == null)
        {
            return NotFound(new
            {
                message = "Không tìm thấy hồ sơ bệnh nhân."
            });
        }

        return Ok(new
        {
            message = "Cập nhật thông tin thành công.",
            data = patient
        });
    }

    // =========================================================
    // GET: api/patients/me/medical-history
    // Lấy lịch sử khám bệnh của bệnh nhân đang đăng nhập
    // =========================================================
    [HttpGet("me/medical-history")]
    public async Task<IActionResult> GetMyMedicalHistory()
    {
        var userId = GetCurrentUserId();

        if (userId == null)
        {
            return Unauthorized(new
            {
                message = "Không xác định được người dùng."
            });
        }

        var history = await _patientService
            .GetMyMedicalHistoryAsync(userId.Value);

        return Ok(history);
    }

    // =========================================================
    // GET: api/patients/me/encounters
    // Danh sách các lượt khám của bệnh nhân đang đăng nhập
    // =========================================================
    [HttpGet("me/encounters")]
    [HasPermission(Permissions.PatientPortal)]
    public async Task<IActionResult> GetMyEncounters()
    {
        var userId = GetCurrentUserId();
        if (userId == null)
        {
            return Unauthorized(new { message = "Không xác định được người dùng." });
        }

        return Ok(await _encounters.GetMyEncountersAsync(userId.Value));
    }

    // =========================================================
    // GET: api/patients/me/encounters/{encounterId}
    // Chi tiết một lượt khám: bệnh án, cận lâm sàng, đơn thuốc, hóa đơn
    // =========================================================
    [HttpGet("me/encounters/{encounterId:int}")]
    [HasPermission(Permissions.PatientPortal)]
    public async Task<IActionResult> GetMyEncounter(int encounterId)
    {
        var userId = GetCurrentUserId();
        if (userId == null)
        {
            return Unauthorized(new { message = "Không xác định được người dùng." });
        }

        var detail = await _encounters.GetMyEncounterAsync(userId.Value, encounterId);
        return detail == null
            ? NotFound(new { message = "Không tìm thấy lượt khám." })
            : Ok(detail);
    }

    // =========================================================
    // GET: api/patients/{patientId}
    // Lấy thông tin bệnh nhân theo PatientId
    // =========================================================
    [HttpGet("{patientId:int}")]
    [HasPermission(Permissions.ClinicalRead)]
    public async Task<IActionResult> GetPatientById(
        int patientId)
    {
        var actor = await _access.GetActorAsync(User);
        if (actor == null || !await _access.CanReadPatientAsync(actor, patientId))
        {
            return Forbid();
        }

        var patient = await _patientService
            .GetPatientByIdAsync(patientId);

        if (patient == null)
        {
            return NotFound(new
            {
                message = "Không tìm thấy bệnh nhân."
            });
        }

        return Ok(patient);
    }

    // =========================================================
    // POST: api/patients/me/avatar
    // Cập nhật ảnh đại diện của bệnh nhân đang đăng nhập
    // =========================================================

    [HttpPost("me/avatar")]
    [RequestSizeLimit(5 * 1024 * 1024)]
    public async Task<IActionResult> UploadMyAvatar(
    IFormFile file)
    {
        var userId = GetCurrentUserId();

        if (userId == null)
        {
            return Unauthorized(new
            {
                message = "Không xác định được người dùng."
            });
        }

        try
        {
            var patient =
                await _patientService.UpdateMyAvatarAsync(
                    userId.Value,
                    file
                );

            if (patient == null)
            {
                return NotFound(new
                {
                    message =
                        "Không tìm thấy hồ sơ bệnh nhân."
                });
            }

            return Ok(new
            {
                message =
                    "Cập nhật ảnh đại diện thành công.",

                data = patient
            });
        }
        catch (Exception ex)
        {
            return BadRequest(new
            {
                message = ex.Message
            });
        }
    }

    // =========================================================
    // Helper
    // Lấy UserId từ JWT
    // =========================================================
    private int? GetCurrentUserId()
    {
        var userIdClaim = User.FindFirst(
            ClaimTypes.NameIdentifier
        );

        if (userIdClaim == null)
        {
            return null;
        }

        if (!int.TryParse(
                userIdClaim.Value,
                out var userId))
        {
            return null;
        }

        return userId;
    }
}
