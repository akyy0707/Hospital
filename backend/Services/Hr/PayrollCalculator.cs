namespace backend.Services.Hr;

public readonly record struct PayrollAmounts(decimal GrossPay, decimal NetPay);

/// <summary>
/// Công thức lương tháng:
/// Gross = làm tròn(lương cơ bản × ngày công thực tế / ngày công chuẩn) + phụ cấp + thưởng;
/// Net = Gross − khấu trừ. Làm tròn tới đồng.
/// </summary>
public static class PayrollCalculator
{
    public const decimal MaxWorkDays = 31;

    public static string? Validate(
        decimal baseSalary,
        decimal allowance,
        decimal workDays,
        decimal standardWorkDays,
        decimal bonus,
        decimal deduction)
    {
        if (baseSalary < 0 || allowance < 0 || bonus < 0 || deduction < 0)
            return "Lương, phụ cấp, thưởng và khấu trừ không được âm.";
        if (standardWorkDays <= 0 || standardWorkDays > MaxWorkDays)
            return "Ngày công chuẩn phải từ 1 đến 31.";
        if (workDays < 0 || workDays > MaxWorkDays)
            return "Ngày công thực tế phải từ 0 đến 31.";
        var gross = Compute(baseSalary, allowance, workDays, standardWorkDays, bonus, 0).GrossPay;
        if (deduction > gross)
            return "Khấu trừ không được lớn hơn tổng thu nhập.";
        return null;
    }

    public static PayrollAmounts Compute(
        decimal baseSalary,
        decimal allowance,
        decimal workDays,
        decimal standardWorkDays,
        decimal bonus,
        decimal deduction)
    {
        var prorated = standardWorkDays <= 0
            ? 0
            : Math.Round(baseSalary * workDays / standardWorkDays, 0, MidpointRounding.AwayFromZero);
        var gross = prorated + allowance + bonus;
        return new PayrollAmounts(gross, gross - deduction);
    }
}
