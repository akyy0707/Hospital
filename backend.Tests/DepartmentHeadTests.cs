using backend.Data;
using backend.Models;
using backend.Services.Billing;
using backend.Services.UserService;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace backend.Tests;

public class DepartmentHeadTests
{
    [Theory]
    [InlineData(new[] { "CASHIER" }, true)]
    [InlineData(new[] { "nurse", "RECEPTIONIST" }, true)]
    [InlineData(new[] { "ADMIN" }, false)]
    [InlineData(new[] { "HR_MANAGER" }, false)]
    [InlineData(new[] { "DOCTOR" }, false)]
    [InlineData(new[] { "PATIENT" }, false)]
    [InlineData(new[] { "CASHIER", "ADMIN" }, false)]
    [InlineData(new string[0], false)]
    public void Hr_can_only_manage_administrative_staff(string[] roles, bool expected)
    {
        Assert.Equal(expected, StaffRolePolicy.IsHrManageableUser(roles));
    }

    [Fact]
    public async Task Revenue_report_groups_successful_transactions_by_vietnam_day_and_method()
    {
        var options = new DbContextOptionsBuilder<HospitalDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;
        using var ctx = new HospitalDbContext(options);
        ctx.Users.AddRange(
            new User { UserId = 1, Username = "p", Email = "p@x", FullName = "Bệnh nhân" },
            new User { UserId = 5, Username = "c", Email = "c@x", FullName = "Thu ngân" });
        ctx.Patients.Add(new Patient { PatientId = 10, UserId = 1, PatientCode = "P10" });

        // 2026-12-01 18:00 UTC = 2026-12-02 01:00 giờ Việt Nam -> thuộc ngày 02/12.
        var lateNightUtc = new DateTime(2026, 12, 1, 18, 0, 0, DateTimeKind.Utc);
        var invoice = new Invoice
        {
            InvoiceId = 1, EncounterId = 1, PatientId = 10, CashierUserId = 5,
            InvoiceNumber = "INV-1", Status = "PartiallyRefunded", TotalAmount = 500000,
            CreatedAt = lateNightUtc
        };
        invoice.Payments.Add(new Payment
        {
            Method = "CASH", Status = "PARTIALLY_REFUNDED", Amount = 300000, CreatedAt = lateNightUtc,
            Transactions =
            {
                new PaymentTransaction { ProcessorUserId = 5, TransactionType = "PAYMENT", Status = "SUCCEEDED", IdempotencyKey = "a", Amount = 300000, CreatedAt = lateNightUtc },
                new PaymentTransaction { ProcessorUserId = 5, TransactionType = "REFUND", Status = "SUCCEEDED", IdempotencyKey = "b", Amount = 50000, CreatedAt = lateNightUtc.AddHours(2) },
                new PaymentTransaction { ProcessorUserId = 5, TransactionType = "PAYMENT", Status = "FAILED", IdempotencyKey = "c", Amount = 999, CreatedAt = lateNightUtc }
            }
        });
        invoice.Payments.Add(new Payment
        {
            Method = "BANK_TRANSFER", Status = "SUCCEEDED", Amount = 100000, CreatedAt = lateNightUtc,
            Transactions =
            {
                new PaymentTransaction { ProcessorUserId = 5, TransactionType = "PAYMENT", Status = "SUCCEEDED", IdempotencyKey = "d", Amount = 100000, CreatedAt = lateNightUtc }
            }
        });
        ctx.Invoices.Add(invoice);
        ctx.SaveChanges();

        var report = await new BillingService(ctx, null!)
            .GetRevenueReportAsync(new DateTime(2026, 12, 1), new DateTime(2026, 12, 2));

        Assert.Equal(1, report.InvoiceCount);
        Assert.Equal(400000, report.TotalCollected);
        Assert.Equal(50000, report.TotalRefunded);
        Assert.Equal(350000, report.NetRevenue);
        Assert.Equal(150000, report.Outstanding);
        Assert.Equal(0, report.ByDay.Single(d => d.Date.Day == 1).Collected);
        Assert.Equal(400000, report.ByDay.Single(d => d.Date.Day == 2).Collected);
        Assert.Equal(300000, report.ByMethod.Single(m => m.Method == "CASH").Collected);
        Assert.Equal(50000, report.ByMethod.Single(m => m.Method == "CASH").Refunded);
    }
}
