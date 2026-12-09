using backend.Authorization;
using System.Security.Claims;
using backend.DTOs.ServiceOrders;
using backend.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using backend.Data;
using backend.Services.LabResultService;

namespace backend.Controllers;

[ApiController]
[Route("api/service-orders")]
[Authorize]
public sealed class ServiceOrdersController : ControllerBase
{
    private readonly ServiceOrderService _service;
    private readonly HospitalDbContext _context;
    private readonly LabResultFileStorage _labResultFileStorage;

    public ServiceOrdersController(
        ServiceOrderService service,
        HospitalDbContext context,
        LabResultFileStorage labResultFileStorage)
    {
        _service = service;
        _context = context;
        _labResultFileStorage = labResultFileStorage;
    }

    [HttpPost]
    [HasPermission(Permissions.ClinicalWrite)]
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
    [HasPermission(Permissions.ServiceOrdersProcess)]
    public async Task<IActionResult> GetQueue([FromQuery] string? type)
    {
        var (allowed, doctorId) = await ResolveDoctorScopeAsync();
        if (!allowed)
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
    [HasPermission(Permissions.ServiceOrdersProcess, Permissions.PatientPortal)]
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
            User.HasPermission(Permissions.ServiceOrdersViewAll));

        return items == null
            ? NotFound(new { message = "Không tìm thấy lượt khám hoặc bạn không có quyền truy cập." })
            : Ok(items);
    }

    [HttpPost("items/{itemId:int}/start")]
    [HasPermission(Permissions.ServiceOrdersProcess)]
    public async Task<IActionResult> Start(int itemId)
    {
        var (allowed, doctorId) = await ResolveDoctorScopeAsync();
        if (!allowed)
        {
            return Forbid();
        }

        try
        {
            var result = await _service.StartAsync(itemId, doctorId);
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
    [HasPermission(Permissions.ServiceOrdersCancel)]
    public async Task<IActionResult> Cancel(int itemId)
    {
        var (allowed, doctorId) = await ResolveDoctorScopeAsync();
        if (!allowed)
        {
            return Forbid();
        }

        try
        {
            var result = await _service.CancelAsync(itemId, doctorId);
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
    [HasPermission(Permissions.ServiceOrdersResults)]
    public async Task<IActionResult> EnterLabResult(
        int itemId,
        [FromBody] CreateLabOrderResultRequest request)
    {
        var (allowed, doctorId) = await ResolveDoctorScopeAsync();
        if (!allowed)
        {
            return Forbid();
        }

        try
        {
            var result = await _service.CreateLabResultAsync(
                itemId,
                doctorId,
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

    [HttpPost("items/{itemId:int}/lab-result/upload")]
    [HasPermission(Permissions.ServiceOrdersResults)]
    [RequestSizeLimit(LabResultFileStorage.MaxFileSize + 256 * 1024)]
    public async Task<IActionResult> UploadLabResult(
        int itemId,
        [FromForm] CreateLabOrderResultUploadRequest request)
    {
        var (allowed, doctorId) = await ResolveDoctorScopeAsync();
        if (!allowed)
        {
            return Forbid();
        }

        if (request.File == null)
        {
            return BadRequest(new { message = "Vui lòng chọn ảnh xét nghiệm." });
        }

        var fileCreated = false;
        var resultSaved = false;
        try
        {
            await _labResultFileStorage.SaveForItemAsync(
                itemId,
                request.File,
                HttpContext.RequestAborted);
            fileCreated = true;

            var result = await _service.CreateLabResultAsync(
                itemId,
                doctorId,
                new CreateLabOrderResultRequest
                {
                    Result = request.Result,
                    Unit = request.Unit,
                    ReferenceRange = request.ReferenceRange,
                    Conclusion = request.Conclusion,
                    ResultDate = request.ResultDate,
                    FileUrl = LabResultFileStorage.FileUrlForItem(itemId)
                });
            if (result == null)
            {
                return NotFound();
            }

            resultSaved = true;
            return Ok(result);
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
        finally
        {
            if (fileCreated && !resultSaved)
            {
                _labResultFileStorage.DeleteForItem(itemId);
            }
        }
    }

    [HttpPost("items/{itemId:int}/imaging-result")]
    [HasPermission(Permissions.ServiceOrdersResults)]
    public async Task<IActionResult> EnterImagingResult(
        int itemId,
        [FromBody] CreateImagingOrderResultRequest request)
    {
        var (allowed, doctorId) = await ResolveDoctorScopeAsync();
        if (!allowed)
        {
            return Forbid();
        }

        try
        {
            var result = await _service.CreateImagingResultAsync(
                itemId,
                doctorId,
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

    [HttpPost("items/{itemId:int}/imaging-result/upload")]
    [HasPermission(Permissions.ServiceOrdersResults)]
    [RequestSizeLimit(LabResultFileStorage.MaxFileSize + 256 * 1024)]
    public async Task<IActionResult> UploadImagingResult(
        int itemId,
        [FromForm] CreateImagingOrderResultUploadRequest request)
    {
        var (allowed, doctorId) = await ResolveDoctorScopeAsync();
        if (!allowed)
        {
            return Forbid();
        }

        if (request.File == null)
        {
            return BadRequest(new { message = "Vui lòng chọn ảnh chẩn đoán hình ảnh." });
        }

        var fileCreated = false;
        var resultSaved = false;
        var updatesExistingResult = false;
        try
        {
            updatesExistingResult = await _service.HasCompletedImagingResultAsync(
                itemId,
                doctorId);
            if (updatesExistingResult)
            {
                await _labResultFileStorage.ReplaceForItemAsync(
                    itemId,
                    request.File,
                    HttpContext.RequestAborted);
            }
            else
            {
                await _labResultFileStorage.SaveForItemAsync(
                    itemId,
                    request.File,
                    HttpContext.RequestAborted);
            }
            fileCreated = true;

            var result = updatesExistingResult
                ? await _service.UpdateImagingResultFileAsync(
                    itemId,
                    doctorId,
                    LabResultFileStorage.ImagingFileUrlForItem(itemId))
                : await _service.CreateImagingResultAsync(
                    itemId,
                    doctorId,
                    new CreateImagingOrderResultRequest
                    {
                        Description = request.Description,
                        Conclusion = request.Conclusion,
                        ResultDate = request.ResultDate,
                        FileUrl = LabResultFileStorage.ImagingFileUrlForItem(itemId)
                    });
            if (result == null)
            {
                return NotFound();
            }

            resultSaved = true;
            return Ok(result);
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
        finally
        {
            if (fileCreated && !resultSaved && !updatesExistingResult)
            {
                _labResultFileStorage.DeleteForItem(itemId);
            }
        }
    }

    // Bác sĩ chỉ thao tác trên chỉ định của mình; admin, điều dưỡng, kỹ thuật viên không bị giới hạn theo bác sĩ.
    private async Task<(bool Allowed, int? DoctorId)> ResolveDoctorScopeAsync()
    {
        if (User.HasPermission(Permissions.ServiceOrdersViewAll) || !User.HasPermission(Permissions.DoctorWorkspace))
        {
            return (true, null);
        }

        var doctorId = await GetCurrentDoctorIdAsync();
        return (doctorId != null, doctorId);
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
