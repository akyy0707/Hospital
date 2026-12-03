using backend.Services.Billing;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace backend.Controllers;

/// <summary>Báo cáo tài chính cho kế toán trưởng (chỉ đọc).</summary>
[ApiController]
[Route("api/reports")]
[Authorize(Roles = "ACCOUNTANT,ADMIN")]
public class ReportsController : ControllerBase
{
    private readonly BillingService _billingService;

    public ReportsController(BillingService billingService)
    {
        _billingService = billingService;
    }

    // GET api/reports/revenue?from=2026-12-01&to=2026-12-31
    [HttpGet("revenue")]
    public async Task<IActionResult> GetRevenue([FromQuery] DateTime? from, [FromQuery] DateTime? to)
    {
        var today = DateTime.UtcNow.AddHours(7).Date;
        try
        {
            return Ok(await _billingService.GetRevenueReportAsync(
                from ?? new DateTime(today.Year, today.Month, 1),
                to ?? today));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }
}
