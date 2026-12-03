using System.Security.Claims;
using backend.Authorization;
using backend.Services;
using backend.Services.Hr;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace backend.Controllers;

/// <summary>Phòng nhân sự: hồ sơ lương và bảng lương tháng.</summary>
[ApiController]
[Route("api/payroll")]
[Authorize]
[HasPermission(Permissions.PayrollManage)]
public class PayrollController : ControllerBase
{
    private readonly PayrollService _payroll;

    public PayrollController(PayrollService payroll)
    {
        _payroll = payroll;
    }

    [HttpGet("salaries")]
    public async Task<IActionResult> GetSalaries() => Ok(await _payroll.GetSalaryProfilesAsync());

    [HttpPut("salaries/{userId:int}")]
    public async Task<IActionResult> SaveSalary(int userId, [FromBody] SaveSalaryRequest request) =>
        ToResponse(await _payroll.SaveSalaryAsync(userId, request, CurrentUserId()));

    [HttpGet("periods")]
    public async Task<IActionResult> GetPeriods() => Ok(await _payroll.GetPeriodsAsync());

    [HttpGet("periods/{periodId:int}")]
    public async Task<IActionResult> GetPeriod(int periodId)
    {
        var period = await _payroll.GetPeriodAsync(periodId);
        return period == null ? NotFound(new { message = "Không tìm thấy bảng lương." }) : Ok(period);
    }

    [HttpPost("periods")]
    public async Task<IActionResult> CreatePeriod([FromBody] CreatePayrollRequest request) =>
        ToResponse(await _payroll.CreatePeriodAsync(request, CurrentUserId()));

    [HttpPost("periods/{periodId:int}/sync")]
    public async Task<IActionResult> SyncStaff(int periodId) =>
        ToResponse(await _payroll.SyncStaffAsync(periodId));

    [HttpPut("periods/{periodId:int}/items/{itemId:int}")]
    public async Task<IActionResult> UpdateItem(int periodId, int itemId, [FromBody] UpdatePayrollItemRequest request) =>
        ToResponse(await _payroll.UpdateItemAsync(periodId, itemId, request));

    [HttpPost("periods/{periodId:int}/approve")]
    public async Task<IActionResult> Approve(int periodId) =>
        ToResponse(await _payroll.ApproveAsync(periodId, CurrentUserId()));

    [HttpPost("periods/{periodId:int}/reopen")]
    public async Task<IActionResult> Reopen(int periodId) =>
        ToResponse(await _payroll.ReopenAsync(periodId));

    [HttpPost("periods/{periodId:int}/pay")]
    public async Task<IActionResult> MarkPaid(int periodId) =>
        ToResponse(await _payroll.MarkPaidAsync(periodId));

    [HttpDelete("periods/{periodId:int}")]
    public async Task<IActionResult> DeletePeriod(int periodId)
    {
        var result = await _payroll.DeletePeriodAsync(periodId);
        return result.Success ? Ok(new { message = "Đã xóa bảng lương nháp." }) : ToResponse(result);
    }

    private int CurrentUserId() =>
        int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : 0;

    private IActionResult ToResponse<T>(ServiceResult<T> result) => ApiResults.From(this, result);
}

/// <summary>Chuyển <see cref="ServiceResult{T}"/> thành mã HTTP thống nhất.</summary>
public static class ApiResults
{
    public static IActionResult From<T>(ControllerBase controller, ServiceResult<T> result) => result.Error switch
    {
        ServiceError.None => controller.Ok(result.Data),
        ServiceError.NotFound => controller.NotFound(new { message = result.Message }),
        ServiceError.Conflict => controller.Conflict(new { message = result.Message }),
        _ => controller.BadRequest(new { message = result.Message })
    };
}
