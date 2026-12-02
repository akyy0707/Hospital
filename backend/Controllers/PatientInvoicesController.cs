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
[Authorize(Roles = "PATIENT")]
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
}
