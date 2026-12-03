using backend.Models;
using backend.Services;
using backend.Services.Finance;

namespace backend.Tests;

/// <summary>Khoản chi của kế toán và báo cáo thu/chi (giờ Việt Nam).</summary>
public class FinanceTests
{
    private static readonly DateTime Yesterday = DateTime.UtcNow.Date.AddDays(-1);

    private static SaveExpenseRequest Expense(decimal amount = 1_500_000, string category = "Điện nước", string description = "Tiền điện tháng 12") =>
        new() { ExpenseDate = Yesterday, Category = category, Amount = amount, Description = description };

    [Fact]
    public async Task Expense_is_created_updated_listed_and_deleted()
    {
        using var db = new TestDb();
        var service = new FinanceService(db.Context);

        var created = await service.CreateExpenseAsync(Expense(), 9);
        Assert.True(created.Success);
        Assert.Equal(9, created.Data!.CreatedByUserId);

        var updated = await service.UpdateExpenseAsync(created.Data.ExpenseId, Expense(2_000_000, "Vật tư y tế", "Găng tay"));
        Assert.Equal(2_000_000, updated.Data!.Amount);

        var list = await service.GetExpensesAsync(Yesterday.AddDays(-1), Yesterday, "Vật tư y tế");
        Assert.Single(list);
        Assert.Empty(await service.GetExpensesAsync(null, null, "Điện nước"));

        Assert.True((await service.DeleteExpenseAsync(created.Data.ExpenseId)).Success);
        Assert.Equal(ServiceError.NotFound, (await service.DeleteExpenseAsync(created.Data.ExpenseId)).Error);
    }

    [Theory]
    [InlineData(0, "Điện nước", "x")]
    [InlineData(-5, "Điện nước", "x")]
    [InlineData(100, "Ăn uống", "x")]
    [InlineData(100, "Điện nước", "  ")]
    [InlineData(100, "Điện nước", "Chi trước cho tương lai", 30)]
    public async Task Expense_validation_rejects_bad_input(double amount, string category, string description, int daysAhead = 0)
    {
        using var db = new TestDb();
        var request = Expense((decimal)amount, category, description);
        request.ExpenseDate = DateTime.UtcNow.Date.AddDays(daysAhead);
        var result = await new FinanceService(db.Context).CreateExpenseAsync(request, 1);
        Assert.Equal(ServiceError.Invalid, result.Error);
    }

    [Fact]
    public async Task Summary_combines_income_payroll_medicine_purchases_and_other_expenses()
    {
        using var db = new TestDb();
        var ctx = db.Context;
        db.AddUser(1, "CASHIER");
        db.AddUser(2, "NURSE");
        ctx.Patients.Add(new Patient { PatientId = 10, UserId = 1, PatientCode = "P10" });
        var inDecember = new DateTime(2026, 12, 10, 3, 0, 0, DateTimeKind.Utc);

        var invoice = new Invoice { InvoiceId = 1, EncounterId = 1, PatientId = 10, CashierUserId = 1, InvoiceNumber = "INV-1", Status = "Paid", TotalAmount = 1_000_000, CreatedAt = inDecember };
        invoice.Payments.Add(new Payment
        {
            Method = "CASH", Status = "SUCCEEDED", Amount = 1_000_000, CreatedAt = inDecember,
            Transactions =
            {
                new PaymentTransaction { ProcessorUserId = 1, TransactionType = "PAYMENT", Status = "SUCCEEDED", IdempotencyKey = "p1", Amount = 1_000_000, CreatedAt = inDecember },
                new PaymentTransaction { ProcessorUserId = 1, TransactionType = "REFUND", Status = "SUCCEEDED", IdempotencyKey = "r1", Amount = 100_000, CreatedAt = inDecember },
                new PaymentTransaction { ProcessorUserId = 1, TransactionType = "PAYMENT", Status = "FAILED", IdempotencyKey = "f1", Amount = 777, CreatedAt = inDecember }
            }
        });
        ctx.Invoices.Add(invoice);

        var paid = new PayrollPeriod { Year = 2026, Month = 11, Status = PayrollStatus.Paid, PaidAt = inDecember, CreatedByUserId = 1 };
        paid.Items.Add(new PayrollItem { UserId = 2, NetPay = 300_000, GrossPay = 300_000 });
        var approvedOnly = new PayrollPeriod { Year = 2026, Month = 12, Status = PayrollStatus.Approved, CreatedByUserId = 1 };
        approvedOnly.Items.Add(new PayrollItem { UserId = 2, NetPay = 999_999, GrossPay = 999_999 });
        ctx.PayrollPeriods.AddRange(paid, approvedOnly);

        ctx.Medicines.Add(new Medicine { MedicineId = 1, MedicineCode = "M1", MedicineName = "Thuốc", Unit = "viên" });
        var batch = new MedicineBatch { MedicineBatchId = 1, MedicineId = 1, BatchNumber = "L1", CostPrice = 2_000, ExpiryDate = new DateTime(2028, 1, 1) };
        ctx.MedicineBatches.Add(batch);
        ctx.StockTransactions.AddRange(
            new StockTransaction { MedicineBatchId = 1, PerformedByUserId = 1, TransactionType = "IN", Quantity = 50, CreatedAt = inDecember },
            new StockTransaction { MedicineBatchId = 1, PerformedByUserId = 1, TransactionType = "OUT", Quantity = 10, CreatedAt = inDecember });

        ctx.Expenses.Add(new Expense { ExpenseDate = new DateTime(2026, 12, 15), Category = "Điện nước", Amount = 150_000, Description = "Điện", CreatedByUserId = 1 });
        await ctx.SaveChangesAsync();

        var result = await new FinanceService(ctx).GetSummaryAsync(new DateTime(2026, 12, 1), new DateTime(2026, 12, 31));
        var s = result.Data!;

        Assert.Equal(1_000_000, s.Collected);
        Assert.Equal(100_000, s.Refunded);
        Assert.Equal(900_000, s.NetIncome);
        Assert.Equal(300_000, s.PayrollExpense);
        Assert.Equal(100_000, s.MedicinePurchaseExpense);
        Assert.Equal(150_000, s.OtherExpense);
        Assert.Equal(550_000, s.TotalExpense);
        Assert.Equal(350_000, s.Profit);
        Assert.Equal(3, s.ExpenseByCategory.Count);
        var december = Assert.Single(s.ByMonth);
        Assert.Equal(900_000, december.Income);
        Assert.Equal(550_000, december.Expense);
    }

    [Fact]
    public async Task Summary_uses_vietnam_day_boundaries()
    {
        using var db = new TestDb();
        var ctx = db.Context;
        db.AddUser(1, "CASHIER");
        // 30/11 18:00 UTC = 01/12 01:00 giờ Việt Nam -> thuộc tháng 12.
        var p = new PayrollPeriod { Year = 2026, Month = 11, Status = PayrollStatus.Paid, PaidAt = new DateTime(2026, 11, 30, 18, 0, 0), CreatedByUserId = 1 };
        p.Items.Add(new PayrollItem { UserId = 1, NetPay = 500_000 });
        ctx.PayrollPeriods.Add(p);
        await ctx.SaveChangesAsync();

        var service = new FinanceService(ctx);
        Assert.Equal(500_000, (await service.GetSummaryAsync(new DateTime(2026, 12, 1), new DateTime(2026, 12, 1))).Data!.PayrollExpense);
        Assert.Equal(0, (await service.GetSummaryAsync(new DateTime(2026, 11, 30), new DateTime(2026, 11, 30))).Data!.PayrollExpense);
    }

    [Fact]
    public async Task Summary_rejects_reversed_or_too_long_range()
    {
        using var db = new TestDb();
        var service = new FinanceService(db.Context);
        Assert.Equal(ServiceError.Invalid, (await service.GetSummaryAsync(new DateTime(2026, 12, 31), new DateTime(2026, 12, 1))).Error);
        Assert.Equal(ServiceError.Invalid, (await service.GetSummaryAsync(new DateTime(2025, 1, 1), new DateTime(2026, 12, 31))).Error);
    }

    [Fact]
    public async Task Summary_lists_every_month_in_range_even_without_data()
    {
        using var db = new TestDb();
        var result = await new FinanceService(db.Context).GetSummaryAsync(new DateTime(2026, 10, 15), new DateTime(2026, 12, 2));
        Assert.Equal([10, 11, 12], result.Data!.ByMonth.Select(m => m.Month));
        Assert.Equal(0, result.Data.Profit);
    }
}
