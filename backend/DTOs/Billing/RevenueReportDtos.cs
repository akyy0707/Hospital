namespace backend.DTOs.Billing;

/// <summary>Báo cáo doanh thu cho kế toán trưởng trong một khoảng ngày (giờ Việt Nam).</summary>
public class RevenueReportResponse
{
    public DateTime From { get; set; }
    public DateTime To { get; set; }

    /// <summary>Số hóa đơn được lập trong kỳ.</summary>
    public int InvoiceCount { get; set; }

    /// <summary>Tổng giá trị hóa đơn lập trong kỳ.</summary>
    public decimal TotalBilled { get; set; }

    /// <summary>Tiền thu thành công trong kỳ (mọi hóa đơn).</summary>
    public decimal TotalCollected { get; set; }

    /// <summary>Tiền hoàn thành công trong kỳ.</summary>
    public decimal TotalRefunded { get; set; }

    public decimal NetRevenue => TotalCollected - TotalRefunded;

    /// <summary>Số còn phải thu của các hóa đơn lập trong kỳ.</summary>
    public decimal Outstanding { get; set; }

    public List<RevenueByMethodItem> ByMethod { get; set; } = new();
    public List<RevenueByDayItem> ByDay { get; set; } = new();
}

public class RevenueByMethodItem
{
    public string Method { get; set; } = string.Empty;
    public int Count { get; set; }
    public decimal Collected { get; set; }
    public decimal Refunded { get; set; }
}

public class RevenueByDayItem
{
    public DateTime Date { get; set; }
    public decimal Collected { get; set; }
    public decimal Refunded { get; set; }
}
