using backend.Authorization;
using System.Security.Claims;
using backend.Services.ImagingResultService;
using backend.Services.LabResultService;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace backend.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
[HasPermission(Permissions.ClinicalRead)]
public class ImagingResultsController : ControllerBase
{
    private readonly ImagingResultService _service;
    private readonly LabResultFileStorage _fileStorage;

    public ImagingResultsController(
        ImagingResultService service,
        LabResultFileStorage fileStorage)
    {
        _service = service;
        _fileStorage = fileStorage;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var userId = GetCurrentUserId();
        return userId == null
            ? Unauthorized()
            : Ok(await _service.GetAllAsync(userId.Value, GetCurrentRole()));
    }

    [HttpGet("patient/{patientId:int}")]
    public async Task<IActionResult> GetByPatient(int patientId)
    {
        var userId = GetCurrentUserId();
        return userId == null
            ? Unauthorized()
            : Ok(await _service.GetByPatientIdAsync(
                patientId,
                userId.Value,
                GetCurrentRole()));
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        var userId = GetCurrentUserId();
        if (userId == null)
        {
            return Unauthorized();
        }

        var result = await _service.GetByIdAsync(id, userId.Value, GetCurrentRole());
        return result == null ? NotFound() : Ok(result);
    }

    [HttpGet("items/{itemId:int}/file")]
    public async Task<IActionResult> GetServiceOrderFile(int itemId)
    {
        var userId = GetCurrentUserId();
        if (userId == null)
        {
            return Unauthorized();
        }

        var result = await _service.GetByServiceOrderItemIdAsync(
            itemId,
            userId.Value,
            GetCurrentRole());
        if (result?.FileUrl != LabResultFileStorage.ImagingFileUrlForItem(itemId))
        {
            return NotFound();
        }

        var file = _fileStorage.OpenForItem(itemId);
        if (file == null)
        {
            return NotFound();
        }

        Response.Headers.CacheControl = "private, no-store";
        return File(file.Value.Stream, file.Value.ContentType);
    }

    [HttpPost]
    public IActionResult Create()
    {
        return Conflict(new
        {
            message = "Kết quả phải được nhập từ một chỉ định chẩn đoán hình ảnh đang chờ."
        });
    }

    [HttpPut("{id:int}")]
    public IActionResult Update(int id)
    {
        return Conflict(new
        {
            message = "Không thể sửa trực tiếp kết quả; hãy xử lý qua chỉ định hình ảnh."
        });
    }

    [HttpDelete("{id:int}")]
    public IActionResult Delete(int id)
    {
        return Conflict(new
        {
            message = "Không thể xóa trực tiếp kết quả đã gắn với chỉ định."
        });
    }

    private int? GetCurrentUserId()
    {
        var claim = User.FindFirst(ClaimTypes.NameIdentifier);
        return claim != null && int.TryParse(claim.Value, out var userId)
            ? userId
            : null;
    }

    private string GetCurrentRole()
    {
        if (User.HasPermission(Permissions.ClinicalReadAll)) return "ADMIN";
        if (User.HasPermission(Permissions.DoctorWorkspace)) return "DOCTOR";
        return "PATIENT";
    }
}
