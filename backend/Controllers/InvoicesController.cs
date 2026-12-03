using backend.Authorization;
using System.Security.Claims;
using backend.DTOs.Billing;
using backend.Services.Billing;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace backend.Controllers;

[ApiController]
[Route("api/invoices")]
// Kế toán trưởng được xem hóa đơn; thao tác thu/lập/hoàn chỉ dành cho thu ngân và admin.
[Authorize]
public class InvoicesController : ControllerBase
{
    private readonly BillingService _billingService;

    public InvoicesController(BillingService billingService)
    {
        _billingService = billingService;
    }

    [HttpGet]
    [HasPermission(Permissions.BillingView)]
    public async Task<IActionResult> GetInvoices([FromQuery] string? status)
        => Ok(await _billingService.GetInvoicesAsync(status));

    [HttpGet("billable-encounters")]
    [HasPermission(Permissions.BillingView)]
    public async Task<IActionResult> GetBillableEncounters()
        => Ok(await _billingService.GetBillableEncountersAsync());

    // Thu ngân quét/nhập mã thanh toán bệnh nhân xuất trình.
    [HttpGet("lookup")]
    [HasPermission(Permissions.BillingCollect)]
    public async Task<IActionResult> LookupByPaymentCode([FromQuery] string? code)
    {
        var result = await _billingService.LookupByPaymentCodeAsync(code);
        return result == null
            ? NotFound(new { message = "Mã thanh toán không hợp lệ hoặc không tồn tại." })
            : Ok(result);
    }

    // Thông tin QR chuyển khoản SePay cho hóa đơn.
    [HttpGet("{invoiceId:int}/bank-transfer")]
    [HasPermission(Permissions.BillingCollect)]
    public async Task<IActionResult> GetBankTransfer(int invoiceId)
    {
        try
        {
            var result = await _billingService.GetBankTransferAsync(invoiceId);
            return result == null ? NotFound(new { message = "Không tìm thấy hóa đơn." }) : Ok(result);
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }

    [HttpGet("{invoiceId:int}")]
    [HasPermission(Permissions.BillingView, Permissions.BillingCollect)]
    public async Task<IActionResult> GetInvoice(int invoiceId)
    {
        var invoice = await _billingService.GetInvoiceAsync(invoiceId);
        return invoice == null ? NotFound() : Ok(invoice);
    }

    [HttpPost]
    [HasPermission(Permissions.BillingCollect)]
    public async Task<IActionResult> CreateInvoice(CreateInvoiceRequest request)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        try
        {
            return Ok(await _billingService.CreateInvoiceAsync(userId, request));
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }

    [HttpPost("{invoiceId:int}/payments")]
    [HasPermission(Permissions.BillingCollect)]
    public async Task<IActionResult> AddPayment(
        int invoiceId,
        CreatePaymentRequest request)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        try
        {
            return Ok(await _billingService.AddPaymentAsync(invoiceId, userId, request));
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }

    [HttpPost("payments/{paymentId:int}/refunds")]
    [HasPermission(Permissions.BillingCollect)]
    public async Task<IActionResult> AddRefund(
        int paymentId,
        CreateRefundRequest request)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        try
        {
            return Ok(await _billingService.AddRefundAsync(paymentId, userId, request));
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }

    private bool TryGetUserId(out int userId)
        => int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out userId);
}
