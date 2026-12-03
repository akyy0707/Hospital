using System.Security.Claims;
using backend.Authorization;
using backend.Services.Finance;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace backend.Controllers;

/// <summary>Phòng kế toán ghi nhận khoản chi khác (ngoài lương và tiền nhập thuốc).</summary>
[ApiController]
[Route("api/expenses")]
[Authorize]
public class ExpensesController : ControllerBase
{
    private readonly FinanceService _finance;

    public ExpensesController(FinanceService finance)
    {
        _finance = finance;
    }

    [HttpGet("categories")]
    [HasPermission(Permissions.ExpensesManage, Permissions.ReportsFinance)]
    public IActionResult GetCategories() => Ok(FinanceService.ExpenseCategories);

    [HttpGet]
    [HasPermission(Permissions.ExpensesManage, Permissions.ReportsFinance)]
    public async Task<IActionResult> GetExpenses(
        [FromQuery] DateTime? from,
        [FromQuery] DateTime? to,
        [FromQuery] string? category) =>
        Ok(await _finance.GetExpensesAsync(from, to, category));

    [HttpPost]
    [HasPermission(Permissions.ExpensesManage)]
    public async Task<IActionResult> Create([FromBody] SaveExpenseRequest request)
    {
        var userId = int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : 0;
        return ApiResults.From(this, await _finance.CreateExpenseAsync(request, userId));
    }

    [HttpPut("{expenseId:int}")]
    [HasPermission(Permissions.ExpensesManage)]
    public async Task<IActionResult> Update(int expenseId, [FromBody] SaveExpenseRequest request) =>
        ApiResults.From(this, await _finance.UpdateExpenseAsync(expenseId, request));

    [HttpDelete("{expenseId:int}")]
    [HasPermission(Permissions.ExpensesManage)]
    public async Task<IActionResult> Delete(int expenseId)
    {
        var result = await _finance.DeleteExpenseAsync(expenseId);
        return result.Success ? Ok(new { message = "Đã xóa khoản chi." }) : ApiResults.From(this, result);
    }
}
