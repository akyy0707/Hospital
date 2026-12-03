using backend.Authorization;
using System.Security.Claims;
using backend.Dtos;
using backend.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace backend.Controllers;

[ApiController]
[Route("api/pharmacist")]
[Authorize]
public class PharmacyController : ControllerBase
{
    private readonly PharmacyService _service;

    public PharmacyController(PharmacyService service)
    {
        _service = service;
    }

    [HttpGet("prescriptions")]
    [HasPermission(Permissions.PharmacyDispense)]
    public async Task<IActionResult> GetQueue() => Ok(await _service.GetQueueAsync());

    // Quét QR nhận thuốc của bệnh nhân (HEALHUB-RX:<mã>) hoặc nhập tay mã 10 ký tự.
    [HttpGet("pickup")]
    [HasPermission(Permissions.PharmacyDispense)]
    public async Task<IActionResult> LookupPickup([FromQuery] string? code)
    {
        var result = await _service.LookupPickupAsync(code);
        return result == null
            ? NotFound(new { message = "Không tìm thấy mã nhận thuốc." })
            : Ok(result);
    }

    [HttpGet("batches/{medicineId:int}")]
    [HasPermission(Permissions.PharmacyDispense)]
    public async Task<IActionResult> GetFefoBatches(int medicineId)
        => Ok(await _service.GetFefoBatchesAsync(medicineId));

    [HttpGet("inventory/batches")]
    [HasPermission(Permissions.PharmacyDispense, Permissions.PharmacyInventory)]
    public async Task<IActionResult> GetBatches([FromQuery] int? medicineId)
        => Ok(await _service.GetBatchesAsync(medicineId));

    [HttpPost("inventory/batches")]
    [HasPermission(Permissions.PharmacyInventory)]
    public async Task<IActionResult> CreateBatch([FromBody] CreateMedicineBatchDto dto)
    {
        var value = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (!int.TryParse(value, out var userId)) return Unauthorized();
        var result = await _service.CreateBatchAsync(userId, dto);
        if (!result.Success) return BadRequest(new { message = result.Error });
        return Ok(result.Data);
    }

    [HttpPost("inventory/adjust")]
    [HasPermission(Permissions.PharmacyInventory)]
    public async Task<IActionResult> AdjustStock([FromBody] AdjustStockDto dto)
    {
        var value = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (!int.TryParse(value, out var userId)) return Unauthorized();
        var result = await _service.AdjustStockAsync(userId, dto);
        if (!result.Success) return BadRequest(new { message = result.Error });
        return Ok(new { message = "Đã cập nhật tồn kho." });
    }

    [HttpPost("prescriptions/{prescriptionId:int}/dispensations")]
    [HasPermission(Permissions.PharmacyDispense)]
    public async Task<IActionResult> Confirm(int prescriptionId, [FromBody] ConfirmDispensationDto dto)
    {
        var value = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (!int.TryParse(value, out var userId)) return Unauthorized();

        var result = await _service.ConfirmAsync(prescriptionId, userId, dto);
        if (!result.Success) return BadRequest(new { message = result.Error });
        return Ok(result.Data);
    }
}
