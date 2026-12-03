using backend.Models;
using backend.Services;
using backend.Services.Hr;
using Microsoft.EntityFrameworkCore;

namespace backend.Tests;

/// <summary>Công thức lương và quy trình bảng lương Draft → Approved → Paid.</summary>
public class PayrollTests
{
    [Theory]
    [InlineData(10_000_000, 0, 26, 26, 0, 0, 10_000_000, 10_000_000)]
    [InlineData(10_000_000, 1_000_000, 13, 26, 0, 0, 6_000_000, 6_000_000)]
    [InlineData(10_000_000, 500_000, 26, 26, 2_000_000, 1_500_000, 12_500_000, 11_000_000)]
    [InlineData(7_000_000, 0, 0, 26, 0, 0, 0, 0)]
    [InlineData(10_000_000, 0, 1, 3, 0, 0, 3_333_333, 3_333_333)]
    [InlineData(5_000_000, 0, 1, 2, 0, 0, 2_500_000, 2_500_000)]
    public void Compute_prorates_base_salary_and_adds_allowance_bonus_minus_deduction(
        double baseSalary, double allowance, double workDays, double standard, double bonus, double deduction,
        double expectedGross, double expectedNet)
    {
        var result = PayrollCalculator.Compute(
            (decimal)baseSalary, (decimal)allowance, (decimal)workDays, (decimal)standard, (decimal)bonus, (decimal)deduction);
        Assert.Equal((decimal)expectedGross, result.GrossPay);
        Assert.Equal((decimal)expectedNet, result.NetPay);
    }

    [Theory]
    [InlineData(-1, 0, 26, 26, 0, 0)]
    [InlineData(1000, 0, 26, 0, 0, 0)]
    [InlineData(1000, 0, 32, 26, 0, 0)]
    [InlineData(1000, 0, 26, 26, 0, 5000)]
    [InlineData(1000, 0, 26, 26, -5, 0)]
    public void Validate_rejects_invalid_inputs(double baseSalary, double allowance, double workDays, double standard, double bonus, double deduction)
    {
        Assert.NotNull(PayrollCalculator.Validate(
            (decimal)baseSalary, (decimal)allowance, (decimal)workDays, (decimal)standard, (decimal)bonus, (decimal)deduction));
    }

    [Fact]
    public void Validate_accepts_normal_month()
    {
        Assert.Null(PayrollCalculator.Validate(10_000_000, 500_000, 24, 26, 0, 200_000));
    }

    // =====================================================
    // PayrollService
    // =====================================================

    private static (TestDb Db, PayrollService Service) Setup()
    {
        var db = new TestDb();
        db.AddUser(1, "HR_MANAGER", "Trưởng phòng");
        db.AddUser(2, "NURSE", "Điều dưỡng A");
        db.AddUser(3, "DOCTOR", "Bác sĩ B");
        db.AddUser(4, "PATIENT", "Bệnh nhân C");
        db.AddUser(5, "CASHIER", "Thu ngân nghỉ việc", isActive: false);
        db.Context.EmployeeSalaries.AddRange(
            new EmployeeSalary { UserId = 2, BaseSalary = 8_000_000, Allowance = 500_000 },
            new EmployeeSalary { UserId = 3, BaseSalary = 20_000_000, Allowance = 2_000_000 });
        db.Context.SaveChanges();
        return (db, new PayrollService(db.Context));
    }

    private static Task<ServiceResult<PayrollPeriodDetailDto>> CreateDecember(PayrollService service) =>
        service.CreatePeriodAsync(new CreatePayrollRequest { Year = 2026, Month = 12, StandardWorkDays = 26 }, 1);

    [Fact]
    public async Task Period_includes_active_staff_and_doctors_but_not_patients_or_locked_accounts()
    {
        var (db, service) = Setup();
        using var _ = db;
        var result = await CreateDecember(service);

        Assert.True(result.Success);
        var userIds = result.Data!.Items.Select(i => i.UserId).OrderBy(x => x).ToList();
        Assert.Equal([1, 2, 3], userIds);
        var doctor = result.Data.Items.Single(i => i.UserId == 3);
        Assert.Equal(22_000_000, doctor.NetPay);
        Assert.Equal(0, result.Data.Items.Single(i => i.UserId == 1).NetPay);
        Assert.Equal(PayrollStatus.Draft, result.Data.Status);
        Assert.Equal(30_500_000, result.Data.TotalNet);
    }

    [Fact]
    public async Task Period_for_same_month_cannot_be_created_twice()
    {
        var (db, service) = Setup();
        using var _ = db;
        await CreateDecember(service);
        Assert.Equal(ServiceError.Conflict, (await CreateDecember(service)).Error);
    }

    [Theory]
    [InlineData(2026, 0, 26)]
    [InlineData(2026, 13, 26)]
    [InlineData(1999, 5, 26)]
    [InlineData(2026, 5, 0)]
    public async Task Period_rejects_invalid_month_or_standard_days(int year, int month, double standard)
    {
        var (db, service) = Setup();
        using var _ = db;
        var result = await service.CreatePeriodAsync(
            new CreatePayrollRequest { Year = year, Month = month, StandardWorkDays = (decimal)standard }, 1);
        Assert.Equal(ServiceError.Invalid, result.Error);
    }

    [Fact]
    public async Task Updating_item_recalculates_pay_from_salary_snapshot()
    {
        var (db, service) = Setup();
        using var _ = db;
        var period = (await CreateDecember(service)).Data!;
        var nurse = period.Items.Single(i => i.UserId == 2);

        var updated = await service.UpdateItemAsync(period.PayrollPeriodId, nurse.PayrollItemId,
            new UpdatePayrollItemRequest { WorkDays = 13, Bonus = 300_000, Deduction = 100_000, Note = "Nghỉ phép" });

        Assert.True(updated.Success);
        Assert.Equal(4_800_000, updated.Data!.GrossPay);
        Assert.Equal(4_700_000, updated.Data.NetPay);
        Assert.Equal("Nghỉ phép", updated.Data.Note);
    }

    [Fact]
    public async Task Item_update_rejects_deduction_larger_than_gross()
    {
        var (db, service) = Setup();
        using var _ = db;
        var period = (await CreateDecember(service)).Data!;
        var nurse = period.Items.Single(i => i.UserId == 2);

        var result = await service.UpdateItemAsync(period.PayrollPeriodId, nurse.PayrollItemId,
            new UpdatePayrollItemRequest { WorkDays = 26, Deduction = 100_000_000 });
        Assert.Equal(ServiceError.Invalid, result.Error);
    }

    [Fact]
    public async Task Approved_period_is_locked_until_reopened()
    {
        var (db, service) = Setup();
        using var _ = db;
        var period = (await CreateDecember(service)).Data!;
        var item = period.Items.First();

        Assert.True((await service.ApproveAsync(period.PayrollPeriodId, 1)).Success);
        var locked = await service.UpdateItemAsync(period.PayrollPeriodId, item.PayrollItemId, new UpdatePayrollItemRequest { WorkDays = 20 });
        Assert.Equal(ServiceError.Conflict, locked.Error);

        Assert.True((await service.ReopenAsync(period.PayrollPeriodId)).Success);
        var editable = await service.UpdateItemAsync(period.PayrollPeriodId, item.PayrollItemId, new UpdatePayrollItemRequest { WorkDays = 20 });
        Assert.True(editable.Success);
    }

    [Fact]
    public async Task Paid_requires_approval_and_records_paid_date()
    {
        var (db, service) = Setup();
        using var _ = db;
        var period = (await CreateDecember(service)).Data!;

        Assert.Equal(ServiceError.Conflict, (await service.MarkPaidAsync(period.PayrollPeriodId)).Error);
        await service.ApproveAsync(period.PayrollPeriodId, 1);
        var paid = await service.MarkPaidAsync(period.PayrollPeriodId);

        Assert.Equal(PayrollStatus.Paid, paid.Data!.Status);
        Assert.NotNull(paid.Data.PaidAt);
        Assert.Equal(ServiceError.Conflict, (await service.ReopenAsync(period.PayrollPeriodId)).Error);
        Assert.Equal(ServiceError.Conflict, (await service.DeletePeriodAsync(period.PayrollPeriodId)).Error);
    }

    [Fact]
    public async Task Empty_period_cannot_be_approved()
    {
        using var db = new TestDb();
        var service = new PayrollService(db.Context);
        var period = (await CreateDecember(service)).Data!;
        Assert.Equal(ServiceError.Invalid, (await service.ApproveAsync(period.PayrollPeriodId, 1)).Error);
    }

    [Fact]
    public async Task Sync_adds_staff_hired_after_draft_was_created()
    {
        var (db, service) = Setup();
        using var _ = db;
        var period = (await CreateDecember(service)).Data!;
        db.AddUser(6, "TECHNICIAN", "Kỹ thuật viên mới");

        var synced = await service.SyncStaffAsync(period.PayrollPeriodId);

        Assert.Equal(4, synced.Data!.EmployeeCount);
        Assert.Contains(synced.Data.Items, i => i.UserId == 6);
    }

    [Fact]
    public async Task Draft_period_can_be_deleted()
    {
        var (db, service) = Setup();
        using var _ = db;
        var period = (await CreateDecember(service)).Data!;

        Assert.True((await service.DeletePeriodAsync(period.PayrollPeriodId)).Success);
        Assert.False(await db.Context.PayrollItems.AnyAsync());
    }

    [Fact]
    public async Task Salary_profile_is_saved_for_staff_but_not_for_patients()
    {
        var (db, service) = Setup();
        using var _ = db;

        var saved = await service.SaveSalaryAsync(1, new SaveSalaryRequest { BaseSalary = 15_000_000, Allowance = 1_000_000 }, 1);
        var patient = await service.SaveSalaryAsync(4, new SaveSalaryRequest { BaseSalary = 1 }, 1);
        var negative = await service.SaveSalaryAsync(2, new SaveSalaryRequest { BaseSalary = -1 }, 1);

        Assert.True(saved.Success);
        Assert.Equal(15_000_000, (await db.Context.EmployeeSalaries.SingleAsync(x => x.UserId == 1)).BaseSalary);
        Assert.Equal(ServiceError.NotFound, patient.Error);
        Assert.Equal(ServiceError.Invalid, negative.Error);
    }

    [Fact]
    public async Task Salary_profiles_list_flags_staff_without_profile()
    {
        var (db, service) = Setup();
        using var _ = db;
        var profiles = await service.GetSalaryProfilesAsync();

        Assert.DoesNotContain(profiles, p => p.UserId == 4);
        Assert.False(profiles.Single(p => p.UserId == 1).HasProfile);
        Assert.True(profiles.Single(p => p.UserId == 3).HasProfile);
        Assert.Contains(profiles, p => p.UserId == 5 && !p.IsActive);
    }
}
