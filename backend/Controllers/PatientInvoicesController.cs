using backend.Authorization;
using System.Security.Claims;
using backend.Services.Billing;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace backend.Controllers;

/// <summary>
/// Bệnh nhân xem hoá đơn của chính mình.
/// </summary>
[ApiController]
[Route("api/invoices/my")]
[Authorize]
[HasPermission(Permissions.PatientPortal)]
public class PatientInvoicesController : ControllerBase
{
    private readonly BillingService _billingService;

    public PatientInvoicesController(BillingService billingService)
    {
        _billingService = billingService;
    }

    [HttpGet]
    public async Task<IActionResult> GetMyInvoices()
    {
        var claim = User.FindFirst(ClaimTypes.NameIdentifier);
        if (claim == null || !int.TryParse(claim.Value, out var userId))
        {
            return Unauthorized();
        }

        return Ok(await _billingService.GetPatientInvoicesAsync(userId));
    }

    // Mã thanh toán của một lượt khám để xuất trình tại quầy thu ngân.
    [HttpGet("payment-code/{encounterId:int}")]
    public async Task<IActionResult> GetPaymentCode(int encounterId)
    {
        if (!TryGetUserId(out var userId))
        {
            return Unauthorized();
        }

        try
        {
            var result = await _billingService.GetOrCreatePaymentCodeAsync(userId, encounterId);
            return result == null ? NotFound(new { message = "Không tìm thấy lượt khám." }) : Ok(result);
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }

    // Mã nhận thuốc: chỉ có sau khi hóa đơn đã thanh toán và còn thuốc chưa nhận.
    [HttpGet("medicine-pickup/{encounterId:int}")]
    public async Task<IActionResult> GetMedicinePickup(int encounterId)
    {
        if (!TryGetUserId(out var userId))
        {
            return Unauthorized();
        }

        try
        {
            var result = await _billingService.GetMedicinePickupAsync(userId, encounterId);
            return result == null ? NotFound(new { message = "Không tìm thấy lượt khám." }) : Ok(result);
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }

    // QR chuyển khoản SePay cho hóa đơn của chính bệnh nhân.
    [HttpGet("{invoiceId:int}/bank-transfer")]
    public async Task<IActionResult> GetBankTransfer(int invoiceId)
    {
        if (!TryGetUserId(out var userId))
        {
            return Unauthorized();
        }

        try
        {
            var result = await _billingService.GetPatientBankTransferAsync(userId, invoiceId);
            return result == null ? NotFound(new { message = "Không tìm thấy hóa đơn." }) : Ok(result);
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }

    private bool TryGetUserId(out int userId)
    {
        userId = 0;
        var claim = User.FindFirst(ClaimTypes.NameIdentifier);
        return claim != null && int.TryParse(claim.Value, out userId);
    }
}
