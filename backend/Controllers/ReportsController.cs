using backend.Authorization;
using backend.Services.Billing;
using backend.Services.Finance;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace backend.Controllers;

/// <summary>Báo cáo tài chính cho phòng kế toán (chỉ đọc).</summary>
[ApiController]
[Route("api/reports")]
[Authorize]
[HasPermission(Permissions.ReportsFinance)]
public class ReportsController : ControllerBase
{
    private readonly BillingService _billingService;
    private readonly FinanceService _financeService;

    public ReportsController(BillingService billingService, FinanceService financeService)
    {
        _billingService = billingService;
        _financeService = financeService;
    }

    // GET api/reports/revenue?from=2026-12-01&to=2026-12-31
    [HttpGet("revenue")]
    public async Task<IActionResult> GetRevenue([FromQuery] DateTime? from, [FromQuery] DateTime? to)
    {
        var (start, end) = DefaultRange(from, to);
        try
        {
            return Ok(await _billingService.GetRevenueReportAsync(start, end));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    // GET api/reports/finance?from=2026-01-01&to=2026-12-31 — thu, chi (lương, nhập thuốc, chi khác), lãi/lỗ
    [HttpGet("finance")]
    public async Task<IActionResult> GetFinance([FromQuery] DateTime? from, [FromQuery] DateTime? to)
    {
        var (start, end) = DefaultRange(from, to);
        return ApiResults.From(this, await _financeService.GetSummaryAsync(start, end));
    }

    private static (DateTime From, DateTime To) DefaultRange(DateTime? from, DateTime? to)
    {
        var today = DateTime.UtcNow.AddHours(7).Date;
        return (from ?? new DateTime(today.Year, today.Month, 1), to ?? today);
    }
}
