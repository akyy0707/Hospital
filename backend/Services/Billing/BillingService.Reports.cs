using backend.DTOs.Billing;
using Microsoft.EntityFrameworkCore;

namespace backend.Services.Billing;

public partial class BillingService
{
    /// <summary>Giờ Việt Nam (UTC+7, không có giờ mùa hè) để chia ngày trong báo cáo.</summary>
    private static readonly TimeSpan VietnamOffset = TimeSpan.FromHours(7);

    /// <summary>
    /// Báo cáo doanh thu theo khoảng ngày [from, to] tính theo giờ Việt Nam.
    /// Dữ liệu thu/hoàn lấy từ sổ giao dịch, chỉ tính giao dịch thành công.
    /// </summary>
    public async Task<RevenueReportResponse> GetRevenueReportAsync(DateTime from, DateTime to)
    {
        var fromDate = from.Date;
        var toDate = to.Date;
        if (toDate < fromDate)
            throw new InvalidOperationException("Ngày kết thúc phải sau hoặc bằng ngày bắt đầu.");
        if ((toDate - fromDate).TotalDays > 366)
            throw new InvalidOperationException("Khoảng thời gian tối đa là 1 năm.");

        var fromUtc = fromDate - VietnamOffset;
        var toUtcExclusive = toDate.AddDays(1) - VietnamOffset;

        var transactions = await _context.PaymentTransactions
            .AsNoTracking()
            .Where(x => x.Status == Succeeded &&
                        x.CreatedAt >= fromUtc &&
                        x.CreatedAt < toUtcExclusive)
            .Select(x => new { x.TransactionType, x.Amount, x.CreatedAt, x.Payment.Method })
            .ToListAsync();

        var invoices = await InvoiceQuery()
            .AsNoTracking()
            .Where(x => x.CreatedAt >= fromUtc && x.CreatedAt < toUtcExclusive)
            .ToListAsync();

        var byDay = new List<RevenueByDayItem>();
        for (var day = fromDate; day <= toDate; day = day.AddDays(1))
        {
            var dayTransactions = transactions
                .Where(x => (x.CreatedAt + VietnamOffset).Date == day)
                .ToList();
            byDay.Add(new RevenueByDayItem
            {
                Date = day,
                Collected = dayTransactions.Where(x => x.TransactionType == PaymentType).Sum(x => x.Amount),
                Refunded = dayTransactions.Where(x => x.TransactionType == RefundType).Sum(x => x.Amount)
            });
        }

        return new RevenueReportResponse
        {
            From = fromDate,
            To = toDate,
            InvoiceCount = invoices.Count,
            TotalBilled = invoices.Sum(x => x.TotalAmount),
            TotalCollected = transactions.Where(x => x.TransactionType == PaymentType).Sum(x => x.Amount),
            TotalRefunded = transactions.Where(x => x.TransactionType == RefundType).Sum(x => x.Amount),
            Outstanding = invoices.Sum(GetBalanceDue),
            ByMethod = transactions
                .GroupBy(x => x.Method)
                .Select(g => new RevenueByMethodItem
                {
                    Method = g.Key,
                    Count = g.Count(x => x.TransactionType == PaymentType),
                    Collected = g.Where(x => x.TransactionType == PaymentType).Sum(x => x.Amount),
                    Refunded = g.Where(x => x.TransactionType == RefundType).Sum(x => x.Amount)
                })
                .OrderByDescending(x => x.Collected)
                .ToList(),
            ByDay = byDay
        };
    }
}
