using backend.Data;
using backend.DTOs.Billing;
using backend.Models;
using backend.Services.Billing;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.Options;
using Xunit;

namespace backend.Tests;

public class PaymentFlowTests
{
    private const string InvoiceNumber = "INV-20261203-A1B2C3D4";

    private static HospitalDbContext CreateContext()
    {
        var options = new DbContextOptionsBuilder<HospitalDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .ConfigureWarnings(w => w.Ignore(InMemoryEventId.TransactionIgnoredWarning))
            .Options;
        var ctx = new HospitalDbContext(options);

        ctx.Users.AddRange(
            new User { UserId = 1, Username = "pa", Email = "a@x", FullName = "Bệnh nhân A" },
            new User { UserId = 2, Username = "pb", Email = "b@x", FullName = "Bệnh nhân B" },
            new User { UserId = 5, Username = "cashier", Email = "c@x", FullName = "Thu ngân" });
        ctx.Patients.AddRange(
            new Patient { PatientId = 10, UserId = 1, PatientCode = "P10" },
            new Patient { PatientId = 11, UserId = 2, PatientCode = "P11" });
        ctx.Appointments.AddRange(
            new Appointment { AppointmentId = 100, PatientId = 10, AppointmentCode = "A100", Status = "Completed" },
            new Appointment { AppointmentId = 101, PatientId = 10, AppointmentCode = "A101", Status = "CheckedIn" });
        ctx.Encounters.AddRange(
            new Encounter { EncounterId = 1, PatientId = 10, AppointmentId = 100, Status = "Closed", PaymentCode = "ABCDEFGH23" },
            new Encounter { EncounterId = 2, PatientId = 10, AppointmentId = 101, Status = "Open", PaymentCode = "OPENCODE23" });
        ctx.Invoices.Add(new Invoice
        {
            InvoiceId = 50, EncounterId = 1, PatientId = 10, CashierUserId = 5,
            InvoiceNumber = InvoiceNumber, Status = "Unpaid", TotalAmount = 150000,
            Items = { new InvoiceItem { Description = "Khám", Quantity = 1, UnitPrice = 150000, LineTotal = 150000 } }
        });
        ctx.SaveChanges();
        return ctx;
    }

    private static BillingService CreateService(HospitalDbContext ctx, SepayOptions? sepay = null) =>
        new(ctx, null!, Options.Create(sepay ?? new SepayOptions
        {
            BankCode = "MBBank",
            AccountNumber = "0123456789",
            AccountName = "BENH VIEN HEALHUB",
            WebhookApiKey = "secret-key"
        }));

    private static SepayWebhookRequest Transfer(long id, decimal amount, string content) => new()
    {
        Id = id,
        Gateway = "MBBank",
        TransferType = "in",
        TransferAmount = amount,
        Content = content,
        ReferenceCode = $"FT{id}"
    };

    [Theory]
    [InlineData("INV20261203A1B2C3D4 thanh toan", InvoiceNumber)]
    [InlineData("NGUYEN VAN A CK INV 20261203 a1b2c3d4", InvoiceNumber)]
    [InlineData("MBVCB.123.INV-20261203-A1B2C3D4.CT tu 0123", InvoiceNumber)]
    [InlineData("chuyen tien an trua", null)]
    public void FindInvoiceNumber_tolerates_bank_formatting(string content, string? expected)
    {
        Assert.Equal(expected, BillingService.FindInvoiceNumber(content));
    }

    [Fact]
    public async Task Lookup_returns_invoice_for_closed_encounter_and_reason_for_open_one()
    {
        using var ctx = CreateContext();
        var service = CreateService(ctx);

        var closed = await service.LookupByPaymentCodeAsync("HEALHUB-PAY:abcdefgh23");
        Assert.NotNull(closed);
        Assert.Equal(50, closed!.Invoice!.InvoiceId);
        Assert.False(closed.CanCreateInvoice);

        var open = await service.LookupByPaymentCodeAsync("OPENCODE23");
        Assert.NotNull(open);
        Assert.Null(open!.Invoice);
        Assert.False(open.CanCreateInvoice);
        Assert.Contains("chưa kết thúc", open.BlockingReason);

        Assert.Null(await service.LookupByPaymentCodeAsync("KHONGTONTAI"));
    }

    [Fact]
    public async Task Patient_payment_code_is_only_issued_for_own_encounter_and_is_stable()
    {
        using var ctx = CreateContext();
        ctx.Encounters.Find(2)!.PaymentCode = null;
        await ctx.SaveChangesAsync();
        var service = CreateService(ctx);

        Assert.Null(await service.GetOrCreatePaymentCodeAsync(2, 2));

        var first = await service.GetOrCreatePaymentCodeAsync(1, 2);
        var second = await service.GetOrCreatePaymentCodeAsync(1, 2);
        Assert.NotNull(first);
        Assert.Equal(10, first!.PaymentCode.Length);
        Assert.Equal(first.PaymentCode, second!.PaymentCode);
    }

    [Fact]
    public async Task Bank_transfer_qr_contains_amount_and_invoice_reference()
    {
        using var ctx = CreateContext();
        var transfer = await CreateService(ctx).GetBankTransferAsync(50);

        Assert.NotNull(transfer);
        Assert.Equal(150000, transfer!.Amount);
        Assert.Equal("INV20261203A1B2C3D4", transfer.TransferContent);
        Assert.StartsWith("https://vietqr.app/img?", transfer.QrImageUrl);
        Assert.Contains("acc=0123456789", transfer.QrImageUrl);
        Assert.Contains("amount=150000", transfer.QrImageUrl);
        Assert.Contains("des=INV20261203A1B2C3D4", transfer.QrImageUrl);
    }

    [Fact]
    public async Task Bank_transfer_requires_configuration_and_owner()
    {
        using var ctx = CreateContext();
        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            CreateService(ctx, new SepayOptions()).GetBankTransferAsync(50));

        Assert.Null(await CreateService(ctx).GetPatientBankTransferAsync(2, 50));
        Assert.NotNull(await CreateService(ctx).GetPatientBankTransferAsync(1, 50));
    }

    [Theory]
    [InlineData("Apikey secret-key", true)]
    [InlineData("apikey   secret-key ", true)]
    [InlineData("Bearer secret-key", false)]
    [InlineData("Apikey wrong", false)]
    [InlineData(null, false)]
    public void Webhook_authorization_uses_apikey_scheme(string? header, bool expected)
    {
        using var ctx = CreateContext();
        Assert.Equal(expected, CreateService(ctx).IsValidSepayAuthorization(header));
    }

    [Fact]
    public void Webhook_is_rejected_when_api_key_is_not_configured()
    {
        using var ctx = CreateContext();
        Assert.False(CreateService(ctx, new SepayOptions()).IsValidSepayAuthorization("Apikey "));
    }

    [Fact]
    public async Task Webhook_records_payment_once_and_marks_invoice_paid()
    {
        using var ctx = CreateContext();
        var service = CreateService(ctx);
        var request = Transfer(9001, 150000, "INV20261203A1B2C3D4 thanh toan vien phi");

        Assert.Equal(SepayWebhookOutcome.Recorded, await service.ApplySepayWebhookAsync(request));
        Assert.Equal(SepayWebhookOutcome.Duplicate, await service.ApplySepayWebhookAsync(request));

        var invoice = await service.GetInvoiceAsync(50);
        Assert.Equal("Paid", invoice!.Status);
        Assert.Equal(150000, invoice.AmountPaid);
        Assert.Equal(0, invoice.BalanceDue);
        var payment = Assert.Single(invoice.Payments);
        Assert.Equal("BANK_TRANSFER", payment.Method);
        Assert.Equal("FT9001", payment.ReferenceNumber);
    }

    [Fact]
    public async Task Webhook_matches_invoice_number_outside_standard_format()
    {
        using var ctx = CreateContext();
        ctx.Invoices.Find(50)!.InvoiceNumber = "INV-DEMO-UNPAID-001";
        await ctx.SaveChangesAsync();
        var service = CreateService(ctx);

        var transfer = await service.GetBankTransferAsync(50);
        Assert.Equal("INVDEMOUNPAID001", transfer!.TransferContent);

        Assert.Equal(SepayWebhookOutcome.Recorded,
            await service.ApplySepayWebhookAsync(Transfer(9010, 150000, "MB 0123 INV DEMO UNPAID 001 chuyen khoan")));
        Assert.Equal("Paid", (await service.GetInvoiceAsync(50))!.Status);
    }

    [Fact]
    public async Task Webhook_partial_transfer_leaves_balance()
    {
        using var ctx = CreateContext();
        var service = CreateService(ctx);

        await service.ApplySepayWebhookAsync(Transfer(9002, 50000, "INV20261203A1B2C3D4"));

        var invoice = await service.GetInvoiceAsync(50);
        Assert.Equal("PartiallyPaid", invoice!.Status);
        Assert.Equal(100000, invoice.BalanceDue);
    }

    [Fact]
    public async Task Webhook_ignores_outgoing_and_unmatched_transfers()
    {
        using var ctx = CreateContext();
        var service = CreateService(ctx);

        var outgoing = Transfer(9003, 150000, "INV20261203A1B2C3D4");
        outgoing.TransferType = "out";
        Assert.Equal(SepayWebhookOutcome.Ignored, await service.ApplySepayWebhookAsync(outgoing));
        Assert.Equal(SepayWebhookOutcome.UnmatchedInvoice,
            await service.ApplySepayWebhookAsync(Transfer(9004, 150000, "chuyen tien")));
        Assert.Equal(SepayWebhookOutcome.UnmatchedInvoice,
            await service.ApplySepayWebhookAsync(Transfer(9005, 150000, "INV20990101FFFFFFFF")));

        Assert.Empty(ctx.Payments);
    }
}
