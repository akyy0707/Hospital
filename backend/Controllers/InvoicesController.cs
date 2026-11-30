using System.Security.Claims;
using backend.DTOs.Billing;
using backend.Services.Billing;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace backend.Controllers;

[ApiController]
[Route("api/invoices")]
[Authorize(Roles = "CASHIER,ADMIN")]
public class InvoicesController : ControllerBase
{
    private readonly BillingService _billingService;

    public InvoicesController(BillingService billingService)
    {
        _billingService = billingService;
    }

    [HttpGet]
    public async Task<IActionResult> GetInvoices([FromQuery] string? status)
        => Ok(await _billingService.GetInvoicesAsync(status));

    [HttpGet("billable-encounters")]
    public async Task<IActionResult> GetBillableEncounters()
        => Ok(await _billingService.GetBillableEncountersAsync());

    [HttpGet("{invoiceId:int}")]
    public async Task<IActionResult> GetInvoice(int invoiceId)
    {
        var invoice = await _billingService.GetInvoiceAsync(invoiceId);
        return invoice == null ? NotFound() : Ok(invoice);
    }

    [HttpPost]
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
