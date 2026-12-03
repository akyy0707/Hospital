namespace backend.Services.Hr;

public sealed class SalaryProfileDto
{
    public int UserId { get; init; }
    public string FullName { get; init; } = string.Empty;
    public string Username { get; init; } = string.Empty;
    public IReadOnlyList<string> Roles { get; init; } = [];
    public bool IsActive { get; init; }
    public decimal BaseSalary { get; init; }
    public decimal Allowance { get; init; }
    public bool HasProfile { get; init; }
    public DateTime? UpdatedAt { get; init; }
}

public sealed class SaveSalaryRequest
{
    public decimal BaseSalary { get; set; }
    public decimal Allowance { get; set; }
}

public sealed class CreatePayrollRequest
{
    public int Year { get; set; }
    public int Month { get; set; }
    public decimal? StandardWorkDays { get; set; }
    public string? Note { get; set; }
}

public sealed class UpdatePayrollItemRequest
{
    public decimal WorkDays { get; set; }
    public decimal Bonus { get; set; }
    public decimal Deduction { get; set; }
    public string? Note { get; set; }
}

public class PayrollPeriodSummaryDto
{
    public int PayrollPeriodId { get; init; }
    public int Year { get; init; }
    public int Month { get; init; }
    public decimal StandardWorkDays { get; init; }
    public string Status { get; init; } = string.Empty;
    public string? Note { get; init; }
    public int EmployeeCount { get; init; }
    public decimal TotalGross { get; init; }
    public decimal TotalDeduction { get; init; }
    public decimal TotalNet { get; init; }
    public DateTime CreatedAt { get; init; }
    public DateTime? ApprovedAt { get; init; }
    public DateTime? PaidAt { get; init; }
}

public sealed class PayrollPeriodDetailDto : PayrollPeriodSummaryDto
{
    public IReadOnlyList<PayrollItemDto> Items { get; init; } = [];
}

public sealed class PayrollItemDto
{
    public int PayrollItemId { get; init; }
    public int UserId { get; init; }
    public string FullName { get; init; } = string.Empty;
    public IReadOnlyList<string> Roles { get; init; } = [];
    public decimal BaseSalary { get; init; }
    public decimal Allowance { get; init; }
    public decimal WorkDays { get; init; }
    public decimal Bonus { get; init; }
    public decimal Deduction { get; init; }
    public decimal GrossPay { get; init; }
    public decimal NetPay { get; init; }
    public string? Note { get; init; }
}
