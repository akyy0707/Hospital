using backend.Data;
using backend.Models;
using backend.Services.Billing;
using Microsoft.EntityFrameworkCore;

namespace backend.Services.Finance;

public sealed class ExpenseDto
{
    public int ExpenseId { get; init; }
    public DateTime ExpenseDate { get; init; }
    public string Category { get; init; } = string.Empty;
    public decimal Amount { get; init; }
    public string Description { get; init; } = string.Empty;
    public int CreatedByUserId { get; init; }
    public DateTime CreatedAt { get; init; }
}

public sealed class SaveExpenseRequest
{
    public DateTime ExpenseDate { get; set; }
    public string Category { get; set; } = string.Empty;
    public decimal Amount { get; set; }
    public string Description { get; set; } = string.Empty;
}

public sealed class FinanceSummaryDto
{
    public DateTime From { get; init; }
    public DateTime To { get; init; }

    /// <summary>Thu: tiền thu thành công − tiền hoàn (theo sổ giao dịch thanh toán).</summary>
    public decimal Collected { get; init; }
    public decimal Refunded { get; init; }
    public decimal NetIncome => Collected - Refunded;

    /// <summary>Chi lương: tổng thực lĩnh của các bảng lương có ngày chi trong kỳ.</summary>
    public decimal PayrollExpense { get; init; }

    /// <summary>Chi nhập thuốc: số lượng nhập kho (giao dịch IN) × giá nhập của lô.</summary>
    public decimal MedicinePurchaseExpense { get; init; }

    /// <summary>Chi khác do kế toán ghi nhận.</summary>
    public decimal OtherExpense { get; init; }

    public decimal TotalExpense => PayrollExpense + MedicinePurchaseExpense + OtherExpense;
    public decimal Profit => NetIncome - TotalExpense;

    public IReadOnlyList<FinanceCategoryItem> ExpenseByCategory { get; init; } = [];
    public IReadOnlyList<FinanceMonthItem> ByMonth { get; init; } = [];
}

public sealed record FinanceCategoryItem(string Category, decimal Amount);

public sealed record FinanceMonthItem(int Year, int Month, decimal Income, decimal Expense)
{
    public decimal Profit => Income - Expense;
}

/// <summary>Thu/chi cho phòng kế toán: khoản chi khác và báo cáo lãi/lỗ theo kỳ (giờ Việt Nam).</summary>
public class FinanceService
{
    public const string PayrollCategory = "Lương nhân viên";
    public const string MedicineCategory = "Nhập thuốc";

    public static readonly IReadOnlyList<string> ExpenseCategories =
    [
        "Điện nước",
        "Vật tư y tế",
        "Thiết bị - bảo trì",
        "Thuê mặt bằng",
        "Marketing",
        "Khác"
    ];

    private static readonly TimeSpan VietnamOffset = TimeSpan.FromHours(7);
    private readonly HospitalDbContext _context;

    public FinanceService(HospitalDbContext context)
    {
        _context = context;
    }

    // =====================================================
    // KHOẢN CHI
    // =====================================================

    public async Task<List<ExpenseDto>> GetExpensesAsync(DateTime? from, DateTime? to, string? category)
    {
        var query = _context.Expenses.AsNoTracking();
        if (from.HasValue)
            query = query.Where(x => x.ExpenseDate >= from.Value.Date);
        if (to.HasValue)
            query = query.Where(x => x.ExpenseDate < to.Value.Date.AddDays(1));
        if (!string.IsNullOrWhiteSpace(category))
            query = query.Where(x => x.Category == category.Trim());

        return await query
            .OrderByDescending(x => x.ExpenseDate)
            .ThenByDescending(x => x.ExpenseId)
            .Select(x => ToDto(x))
            .ToListAsync();
    }

    public async Task<ServiceResult<ExpenseDto>> CreateExpenseAsync(SaveExpenseRequest request, int actorUserId)
    {
        var error = Validate(request);
        if (error != null)
            return ServiceResult<ExpenseDto>.Invalid(error);

        var expense = new Expense
        {
            ExpenseDate = request.ExpenseDate.Date,
            Category = request.Category.Trim(),
            Amount = request.Amount,
            Description = request.Description.Trim(),
            CreatedByUserId = actorUserId,
            CreatedAt = DateTime.UtcNow
        };
        _context.Expenses.Add(expense);
        await _context.SaveChangesAsync();
        return ServiceResult<ExpenseDto>.Ok(ToDto(expense));
    }

    public async Task<ServiceResult<ExpenseDto>> UpdateExpenseAsync(int expenseId, SaveExpenseRequest request)
    {
        var expense = await _context.Expenses.FirstOrDefaultAsync(x => x.ExpenseId == expenseId);
        if (expense == null)
            return ServiceResult<ExpenseDto>.NotFound("Không tìm thấy khoản chi.");
        var error = Validate(request);
        if (error != null)
            return ServiceResult<ExpenseDto>.Invalid(error);

        expense.ExpenseDate = request.ExpenseDate.Date;
        expense.Category = request.Category.Trim();
        expense.Amount = request.Amount;
        expense.Description = request.Description.Trim();
        expense.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();
        return ServiceResult<ExpenseDto>.Ok(ToDto(expense));
    }

    public async Task<ServiceResult<bool>> DeleteExpenseAsync(int expenseId)
    {
        var expense = await _context.Expenses.FirstOrDefaultAsync(x => x.ExpenseId == expenseId);
        if (expense == null)
            return ServiceResult<bool>.NotFound("Không tìm thấy khoản chi.");
        _context.Expenses.Remove(expense);
        await _context.SaveChangesAsync();
        return ServiceResult<bool>.Ok(true);
    }

    // =====================================================
    // BÁO CÁO THU / CHI
    // =====================================================

    public async Task<ServiceResult<FinanceSummaryDto>> GetSummaryAsync(DateTime from, DateTime to)
    {
        var fromDate = from.Date;
        var toDate = to.Date;
        if (toDate < fromDate)
            return ServiceResult<FinanceSummaryDto>.Invalid("Ngày kết thúc phải sau hoặc bằng ngày bắt đầu.");
        if ((toDate - fromDate).TotalDays > 366)
            return ServiceResult<FinanceSummaryDto>.Invalid("Khoảng thời gian tối đa là 1 năm.");

        var fromUtc = fromDate - VietnamOffset;
        var toUtcExclusive = toDate.AddDays(1) - VietnamOffset;

        var transactions = await _context.PaymentTransactions
            .AsNoTracking()
            .Where(x => x.Status == BillingService.Succeeded && x.CreatedAt >= fromUtc && x.CreatedAt < toUtcExclusive)
            .Select(x => new { x.TransactionType, x.Amount, x.CreatedAt })
            .ToListAsync();

        var payroll = await _context.PayrollPeriods
            .AsNoTracking()
            .Where(x => x.Status == PayrollStatus.Paid && x.PaidAt >= fromUtc && x.PaidAt < toUtcExclusive)
            .Select(x => new { PaidAt = x.PaidAt!.Value, Net = x.Items.Sum(i => i.NetPay) })
            .ToListAsync();

        var purchases = await _context.StockTransactions
            .AsNoTracking()
            .Where(x => x.TransactionType == "IN" && x.CreatedAt >= fromUtc && x.CreatedAt < toUtcExclusive)
            .Select(x => new { x.CreatedAt, Amount = x.Quantity * (x.MedicineBatch.CostPrice ?? 0) })
            .ToListAsync();

        // Khoản chi khác lưu theo ngày (không có giờ), so sánh trực tiếp với ngày giờ Việt Nam.
        var others = await _context.Expenses
            .AsNoTracking()
            .Where(x => x.ExpenseDate >= fromDate && x.ExpenseDate < toDate.AddDays(1))
            .Select(x => new { x.ExpenseDate, x.Category, x.Amount })
            .ToListAsync();

        var collected = transactions.Where(x => x.TransactionType == BillingService.PaymentType).Sum(x => x.Amount);
        var refunded = transactions.Where(x => x.TransactionType == BillingService.RefundType).Sum(x => x.Amount);
        var payrollTotal = payroll.Sum(x => x.Net);
        var purchaseTotal = purchases.Sum(x => x.Amount);

        var byCategory = new List<FinanceCategoryItem>();
        if (payrollTotal > 0)
            byCategory.Add(new FinanceCategoryItem(PayrollCategory, payrollTotal));
        if (purchaseTotal > 0)
            byCategory.Add(new FinanceCategoryItem(MedicineCategory, purchaseTotal));
        byCategory.AddRange(others
            .GroupBy(x => x.Category)
            .Select(g => new FinanceCategoryItem(g.Key, g.Sum(x => x.Amount))));

        var byMonth = new List<FinanceMonthItem>();
        for (var month = new DateTime(fromDate.Year, fromDate.Month, 1); month <= toDate; month = month.AddMonths(1))
        {
            bool InMonth(DateTime utc) => (utc + VietnamOffset).Year == month.Year && (utc + VietnamOffset).Month == month.Month;
            var income = transactions.Where(x => InMonth(x.CreatedAt))
                .Sum(x => x.TransactionType == BillingService.RefundType ? -x.Amount : x.Amount);
            var expense = payroll.Where(x => InMonth(x.PaidAt)).Sum(x => x.Net)
                + purchases.Where(x => InMonth(x.CreatedAt)).Sum(x => x.Amount)
                + others.Where(x => x.ExpenseDate.Year == month.Year && x.ExpenseDate.Month == month.Month).Sum(x => x.Amount);
            byMonth.Add(new FinanceMonthItem(month.Year, month.Month, income, expense));
        }

        return ServiceResult<FinanceSummaryDto>.Ok(new FinanceSummaryDto
        {
            From = fromDate,
            To = toDate,
            Collected = collected,
            Refunded = refunded,
            PayrollExpense = payrollTotal,
            MedicinePurchaseExpense = purchaseTotal,
            OtherExpense = others.Sum(x => x.Amount),
            ExpenseByCategory = byCategory.OrderByDescending(x => x.Amount).ToList(),
            ByMonth = byMonth
        });
    }

    private static string? Validate(SaveExpenseRequest request)
    {
        if (request.Amount <= 0)
            return "Số tiền chi phải lớn hơn 0.";
        if (request.Amount > 100_000_000_000)
            return "Số tiền chi vượt giới hạn cho phép.";
        if (!ExpenseCategories.Contains(request.Category?.Trim() ?? string.Empty))
            return "Danh mục chi không hợp lệ.";
        if (string.IsNullOrWhiteSpace(request.Description))
            return "Vui lòng nhập nội dung khoản chi.";
        if (request.Description.Trim().Length > 500)
            return "Nội dung khoản chi tối đa 500 ký tự.";
        if (request.ExpenseDate == default || request.ExpenseDate.Date > DateTime.UtcNow.Date.AddDays(1))
            return "Ngày chi không hợp lệ.";
        return null;
    }

    private static ExpenseDto ToDto(Expense x) => new()
    {
        ExpenseId = x.ExpenseId,
        ExpenseDate = x.ExpenseDate,
        Category = x.Category,
        Amount = x.Amount,
        Description = x.Description,
        CreatedByUserId = x.CreatedByUserId,
        CreatedAt = x.CreatedAt
    };
}
