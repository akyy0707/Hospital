namespace backend.Models;

/// <summary>Hồ sơ lương hiện hành của một nhân viên.</summary>
public class EmployeeSalary
{
    public int UserId { get; set; }

    /// <summary>Lương cơ bản cho đủ ngày công chuẩn của tháng.</summary>
    public decimal BaseSalary { get; set; }

    /// <summary>Phụ cấp cố định hằng tháng.</summary>
    public decimal Allowance { get; set; }

    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public int? UpdatedByUserId { get; set; }

    public User User { get; set; } = null!;
}

/// <summary>Bảng lương một tháng. Draft → Approved → Paid.</summary>
public class PayrollPeriod
{
    public int PayrollPeriodId { get; set; }

    public int Year { get; set; }

    public int Month { get; set; }

    public decimal StandardWorkDays { get; set; } = 26;

    public string Status { get; set; } = PayrollStatus.Draft;

    public string? Note { get; set; }

    public int CreatedByUserId { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime? ApprovedAt { get; set; }

    public int? ApprovedByUserId { get; set; }

    public DateTime? PaidAt { get; set; }

    public ICollection<PayrollItem> Items { get; set; } = new List<PayrollItem>();
}

/// <summary>Dòng lương của một nhân viên trong bảng lương (chụp lại mức lương lúc lập).</summary>
public class PayrollItem
{
    public int PayrollItemId { get; set; }

    public int PayrollPeriodId { get; set; }

    public int UserId { get; set; }

    public decimal BaseSalary { get; set; }

    public decimal Allowance { get; set; }

    public decimal WorkDays { get; set; }

    public decimal Bonus { get; set; }

    public decimal Deduction { get; set; }

    public decimal GrossPay { get; set; }

    public decimal NetPay { get; set; }

    public string? Note { get; set; }

    public PayrollPeriod PayrollPeriod { get; set; } = null!;

    public User User { get; set; } = null!;
}

public static class PayrollStatus
{
    public const string Draft = "Draft";
    public const string Approved = "Approved";
    public const string Paid = "Paid";
}

/// <summary>Khoản chi khác do kế toán ghi nhận (ngoài lương và tiền nhập thuốc).</summary>
public class Expense
{
    public int ExpenseId { get; set; }

    public DateTime ExpenseDate { get; set; }

    public string Category { get; set; } = string.Empty;

    public decimal Amount { get; set; }

    public string Description { get; set; } = string.Empty;

    public int CreatedByUserId { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime? UpdatedAt { get; set; }
}
