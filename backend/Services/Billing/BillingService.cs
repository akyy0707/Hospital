using System.Data;
using backend.Data;
using backend.DTOs.Billing;
using backend.Models;
using backend.Services.Notification;
using Microsoft.EntityFrameworkCore;

namespace backend.Services.Billing;

public partial class BillingService
{
    private const string Succeeded = "SUCCEEDED";
    private const string Failed = "FAILED";
    private const string PaymentType = "PAYMENT";
    private const string RefundType = "REFUND";
    private readonly HospitalDbContext _context;

    private readonly INotificationService _notifications;

    public BillingService(HospitalDbContext context, INotificationService notifications)
    {
        _context = context;
        _notifications = notifications;
    }

    public async Task<List<InvoiceResponse>> GetInvoicesAsync(string? status)
    {
        var query = InvoiceQuery();
        if (!string.IsNullOrWhiteSpace(status))
            query = query.Where(x => x.Status == status.Trim());

        return (await query.OrderByDescending(x => x.CreatedAt).ToListAsync())
            .Select(MapInvoice)
            .ToList();
    }

    public async Task<InvoiceResponse?> GetInvoiceByEncounterAsync(int encounterId)
    {
        var invoice = await InvoiceQuery().FirstOrDefaultAsync(x => x.EncounterId == encounterId);
        return invoice == null ? null : MapInvoice(invoice);
    }

    public async Task<List<InvoiceResponse>> GetPatientInvoicesAsync(int userId)
    {
        var patientId = await _context.Patients
            .AsNoTracking()
            .Where(x => x.UserId == userId)
            .Select(x => (int?)x.PatientId)
            .FirstOrDefaultAsync();
        if (patientId == null)
            return [];

        return (await InvoiceQuery()
                .Where(x => x.PatientId == patientId)
                .OrderByDescending(x => x.CreatedAt)
                .ToListAsync())
            .Select(MapInvoice)
            .ToList();
    }
    public async Task<List<BillableEncounterResponse>> GetBillableEncountersAsync()
    {
        var encounters = await _context.Encounters
            .Where(x => x.Status == "Closed" &&
                        !_context.Invoices.Any(i => i.EncounterId == x.EncounterId))
            .Include(x => x.Patient).ThenInclude(x => x.User)
            .Include(x => x.Appointment).ThenInclude(x => x.Service)
            .OrderByDescending(x => x.CheckedInAt)
            .ToListAsync();
        var encounterIds = encounters.Select(e => e.EncounterId).ToList();
        var appointmentIds = encounters.Select(e => e.AppointmentId).ToList();
        var withMedicine = await _context.PrescriptionItems
            .Where(i => (i.Prescription.EncounterId != null && encounterIds.Contains(i.Prescription.EncounterId.Value)) ||
                        appointmentIds.Contains(i.Prescription.MedicalRecord.AppointmentId))
            .Select(i => new { i.Prescription.EncounterId, i.Prescription.MedicalRecord.AppointmentId })
            .Distinct()
            .ToListAsync();
        return encounters
            .Where(x => x.Appointment.Service is { Price: > 0 } ||
                        withMedicine.Any(m => m.EncounterId == x.EncounterId || m.AppointmentId == x.AppointmentId))
            .Select(x => new BillableEncounterResponse
            {
                EncounterId = x.EncounterId,
                PatientName = x.Patient.User.FullName,
                AppointmentDate = x.Appointment.AppointmentDate,
                ServiceName = x.Appointment.Service?.ServiceName,
                ServicePrice = x.Appointment.Service?.Price ?? 0
            })
            .ToList();
    }

    public async Task<InvoiceResponse?> GetInvoiceAsync(int invoiceId)
    {
        var invoice = await InvoiceQuery().FirstOrDefaultAsync(x => x.InvoiceId == invoiceId);
        return invoice == null ? null : MapInvoice(invoice);
    }

    public async Task<InvoiceResponse> CreateInvoiceAsync(
        int userId,
        CreateInvoiceRequest request)
    {
        if (request.EncounterId <= 0)
            throw new InvalidOperationException("Encounter không hợp lệ.");

        await using var transaction = await _context.Database
            .BeginTransactionAsync(IsolationLevel.Serializable);

        if (await _context.Invoices.AnyAsync(x => x.EncounterId == request.EncounterId))
            throw new InvalidOperationException("Encounter này đã có hóa đơn.");

        var encounter = await _context.Encounters
            .Include(x => x.Patient).ThenInclude(x => x.User)
            .Include(x => x.Appointment).ThenInclude(x => x.Service)
            .FirstOrDefaultAsync(x => x.EncounterId == request.EncounterId);
        if (encounter == null)
            throw new KeyNotFoundException("Không tìm thấy Encounter.");

        var blockingReason = await GetInvoiceBlockingReasonAsync(encounter);
        if (blockingReason != null)
            throw new InvalidOperationException(blockingReason);

        var items = new List<InvoiceItem>();
        var service = encounter.Appointment.Service;
        if (service is { Price: > 0 })
        {
            items.Add(new InvoiceItem
            {
                Description = service.ServiceName,
                Quantity = 1,
                UnitPrice = service.Price,
                LineTotal = service.Price
            });
        }

        // Thanh toán trước khi lấy thuốc: thuốc tính theo số lượng kê, giá chốt tại lúc lập hóa đơn.
        var prescriptionItems = await PrescriptionItemsOf(encounter.EncounterId, encounter.AppointmentId)
            .Include(x => x.Medicine)
            .OrderBy(x => x.PrescriptionItemId)
            .ToListAsync();
        items.AddRange(prescriptionItems.Select(x =>
        {
            var unitPrice = x.Medicine.Price ?? 0;
            return new InvoiceItem
            {
                Description = $"{x.Medicine.MedicineName} ({x.Medicine.Unit})",
                PrescriptionItemId = x.PrescriptionItemId,
                Quantity = x.Quantity,
                UnitPrice = unitPrice,
                LineTotal = unitPrice * x.Quantity
            };
        }));

        if (items.Count == 0)
            throw new InvalidOperationException("Encounter chưa có khoản phí để lập hóa đơn.");

        var invoice = new Invoice
        {
            EncounterId = encounter.EncounterId,
            PatientId = encounter.PatientId,
            CashierUserId = userId,
            InvoiceNumber = $"INV-{DateTime.UtcNow:yyyyMMdd}-{Guid.NewGuid():N}"[..21].ToUpperInvariant(),
            Status = "Unpaid",
            TotalAmount = items.Sum(x => x.LineTotal),
            CreatedAt = DateTime.UtcNow,
            Items = items
        };

        _context.Invoices.Add(invoice);
        await _context.SaveChangesAsync();
        await transaction.CommitAsync();
        await _notifications.TryNotifyPatientAsync(
            _context,
            invoice.PatientId,
            "Hóa đơn mới",
            $"Hóa đơn {invoice.InvoiceNumber} với tổng tiền {invoice.TotalAmount:N0} đã được lập.",
            "BILLING",
            invoice.InvoiceId);

        return (await GetInvoiceAsync(invoice.InvoiceId))!;
    }

    public async Task<InvoiceResponse> AddPaymentAsync(
        int invoiceId,
        int userId,
        CreatePaymentRequest request)
    {
        ValidateIdempotencyKey(request.IdempotencyKey);
        request.IdempotencyKey = request.IdempotencyKey.Trim();
        ValidateAmount(request.Amount, "Số tiền thanh toán");

        var method = request.Method.Trim().ToUpperInvariant();
        if (method is not ("CASH" or "CARD" or "BANK_TRANSFER"))
            throw new InvalidOperationException("Phương thức thanh toán không hợp lệ.");

        var status = NormalizeTransactionStatus(request.Status);
        var failureMessage = NormalizeOptionalText(request.FailureMessage, 500);
        if (status == Failed && string.IsNullOrWhiteSpace(failureMessage))
            failureMessage = "Giao dịch thanh toán thất bại.";
        var referenceNumber = NormalizeOptionalText(request.ReferenceNumber, 100);

        await using var transaction = await _context.Database
            .BeginTransactionAsync(IsolationLevel.Serializable);

        var duplicate = await PaymentTransactionQuery()
            .FirstOrDefaultAsync(x => x.IdempotencyKey == request.IdempotencyKey);
        if (duplicate != null)
        {
            if (duplicate.Payment.InvoiceId != invoiceId ||
                duplicate.TransactionType != PaymentType ||
                duplicate.Amount != request.Amount ||
                duplicate.Status != status ||
                duplicate.Payment.Method != method ||
                duplicate.ReferenceNumber != referenceNumber ||
                duplicate.FailureMessage != failureMessage)
                throw new InvalidOperationException("Idempotency key đã được dùng cho giao dịch khác.");

            await transaction.CommitAsync();
            return MapInvoice(duplicate.Payment.Invoice);
        }

        var invoice = await LoadInvoiceForUpdateAsync(invoiceId);
        if (invoice == null)
            throw new KeyNotFoundException("Không tìm thấy hóa đơn.");

        if (status == Succeeded && request.Amount > GetBalanceDue(invoice))
            throw new InvalidOperationException("Số tiền thanh toán vượt quá số dư hóa đơn.");

        var now = DateTime.UtcNow;
        var payment = new Payment
        {
            InvoiceId = invoiceId,
            ReceiverUserId = status == Succeeded ? userId : null,
            Status = status,
            Method = method,
            ReferenceNumber = referenceNumber,
            Amount = request.Amount,
            CreatedAt = now
        };
        payment.Transactions.Add(new PaymentTransaction
        {
            ProcessorUserId = userId,
            TransactionType = PaymentType,
            Status = status,
            IdempotencyKey = request.IdempotencyKey,
            ReferenceNumber = referenceNumber,
            FailureMessage = failureMessage,
            Amount = request.Amount,
            CreatedAt = now
        });

        invoice.Payments.Add(payment);
        await _context.SaveChangesAsync();
        UpdateInvoiceStatus(invoice);
        await _context.SaveChangesAsync();
        await transaction.CommitAsync();

        if (status == Succeeded)
        {
            await _notifications.TryNotifyPatientAsync(
                _context,
                invoice.PatientId,
                "Thanh toán thành công",
                $"Đã ghi nhận thanh toán {request.Amount:N0} cho hóa đơn {invoice.InvoiceNumber}." +
                    await PharmacyHintAsync(invoice),
                "BILLING",
                invoice.InvoiceId);
        }

        return (await GetInvoiceAsync(invoiceId))!;
    }

    public async Task<InvoiceResponse> AddRefundAsync(
        int paymentId,
        int userId,
        CreateRefundRequest request)
    {
        ValidateIdempotencyKey(request.IdempotencyKey);
        request.IdempotencyKey = request.IdempotencyKey.Trim();
        ValidateAmount(request.Amount, "Số tiền hoàn");
        if (string.IsNullOrWhiteSpace(request.Reason))
            throw new InvalidOperationException("Vui lòng nhập lý do hoàn tiền.");
        var reason = request.Reason.Trim();
        if (reason.Length > 500)
            throw new InvalidOperationException("Lý do hoàn tiền tối đa 500 ký tự.");

        var status = NormalizeTransactionStatus(request.Status);
        var failureMessage = NormalizeOptionalText(request.FailureMessage, 500);
        if (status == Failed && string.IsNullOrWhiteSpace(failureMessage))
            failureMessage = "Giao dịch hoàn tiền thất bại.";

        await using var transaction = await _context.Database
            .BeginTransactionAsync(IsolationLevel.Serializable);

        var duplicate = await PaymentTransactionQuery()
            .FirstOrDefaultAsync(x => x.IdempotencyKey == request.IdempotencyKey);
        if (duplicate != null)
        {
            if (duplicate.PaymentId != paymentId ||
                duplicate.TransactionType != RefundType ||
                duplicate.Amount != request.Amount ||
                duplicate.Status != status ||
                duplicate.Reason != reason ||
                duplicate.FailureMessage != failureMessage)
                throw new InvalidOperationException("Idempotency key đã được dùng cho giao dịch khác.");

            await transaction.CommitAsync();
            return MapInvoice(duplicate.Payment.Invoice);
        }

        var payment = await _context.Payments
            .Include(x => x.Transactions)
            .Include(x => x.Invoice).ThenInclude(x => x.Patient).ThenInclude(x => x.User)
            .Include(x => x.Invoice).ThenInclude(x => x.Items)
            .Include(x => x.Invoice).ThenInclude(x => x.Payments).ThenInclude(x => x.Transactions)
            .FirstOrDefaultAsync(x => x.PaymentId == paymentId);
        if (payment == null)
            throw new KeyNotFoundException("Không tìm thấy giao dịch thanh toán.");

        var refundable = GetSuccessfulAmount(payment.Transactions, PaymentType) -
                         GetSuccessfulAmount(payment.Transactions, RefundType);
        if (status == Succeeded && request.Amount > refundable)
            throw new InvalidOperationException("Số tiền hoàn vượt quá phần thanh toán chưa hoàn.");

        payment.Transactions.Add(new PaymentTransaction
        {
            ProcessorUserId = userId,
            TransactionType = RefundType,
            Status = status,
            IdempotencyKey = request.IdempotencyKey,
            Reason = reason,
            FailureMessage = failureMessage,
            Amount = request.Amount,
            CreatedAt = DateTime.UtcNow
        });

        await _context.SaveChangesAsync();
        UpdatePaymentStatus(payment);
        UpdateInvoiceStatus(payment.Invoice);
        await _context.SaveChangesAsync();
        await transaction.CommitAsync();

        return (await GetInvoiceAsync(payment.InvoiceId))!;
    }

    private IQueryable<Invoice> InvoiceQuery()
        => _context.Invoices
            .Include(x => x.Patient).ThenInclude(x => x.User)
            .Include(x => x.Items)
            .Include(x => x.Payments).ThenInclude(x => x.Transactions);

    private IQueryable<PaymentTransaction> PaymentTransactionQuery()
        => _context.PaymentTransactions
            .Include(x => x.Payment).ThenInclude(x => x.Invoice)
                .ThenInclude(x => x.Patient).ThenInclude(x => x.User)
            .Include(x => x.Payment).ThenInclude(x => x.Invoice).ThenInclude(x => x.Items)
            .Include(x => x.Payment).ThenInclude(x => x.Invoice)
                .ThenInclude(x => x.Payments).ThenInclude(x => x.Transactions);

    private Task<Invoice?> LoadInvoiceForUpdateAsync(int invoiceId)
        => InvoiceQuery().FirstOrDefaultAsync(x => x.InvoiceId == invoiceId);

    private static void ValidateIdempotencyKey(string key)
    {
        if (string.IsNullOrWhiteSpace(key) || key.Trim().Length > 100)
            throw new InvalidOperationException("Idempotency key bắt buộc và tối đa 100 ký tự.");
    }

    private static void ValidateAmount(decimal amount, string label)
    {
        if (amount <= 0)
            throw new InvalidOperationException($"{label} phải lớn hơn 0.");
        if (amount != decimal.Round(amount, 2))
            throw new InvalidOperationException($"{label} chỉ được có tối đa 2 chữ số thập phân.");
    }

    private static string NormalizeTransactionStatus(string status)
    {
        var normalized = status.Trim().ToUpperInvariant();
        if (normalized is not (Succeeded or Failed))
            throw new InvalidOperationException("Trạng thái giao dịch không hợp lệ.");
        return normalized;
    }

    private static string? NormalizeOptionalText(string? value, int maxLength)
    {
        if (string.IsNullOrWhiteSpace(value))
            return null;
        var normalized = value.Trim();
        if (normalized.Length > maxLength)
            throw new InvalidOperationException($"Nội dung tối đa {maxLength} ký tự.");
        return normalized;
    }

    private static decimal GetSuccessfulAmount(
        IEnumerable<PaymentTransaction> transactions,
        string transactionType)
        => transactions
            .Where(x => x.TransactionType == transactionType && x.Status == Succeeded)
            .Sum(x => x.Amount);

    private static decimal GetPaidAmount(Invoice invoice)
        => invoice.Payments.SelectMany(x => x.Transactions)
            .Where(x => x.TransactionType == PaymentType && x.Status == Succeeded)
            .Sum(x => x.Amount);

    private static decimal GetRefundedAmount(Invoice invoice)
        => invoice.Payments.SelectMany(x => x.Transactions)
            .Where(x => x.TransactionType == RefundType && x.Status == Succeeded)
            .Sum(x => x.Amount);

    private static decimal GetBalanceDue(Invoice invoice)
        => Math.Max(0, invoice.TotalAmount - GetPaidAmount(invoice) + GetRefundedAmount(invoice));

    private static void UpdatePaymentStatus(Payment payment)
    {
        var paid = GetSuccessfulAmount(payment.Transactions, PaymentType);
        if (paid == 0)
        {
            payment.Status = Failed;
            return;
        }

        var refunded = GetSuccessfulAmount(payment.Transactions, RefundType);
        payment.Status = refunded >= paid
            ? "REFUNDED"
            : refunded > 0
                ? "PARTIALLY_REFUNDED"
                : Succeeded;
    }

    private static void UpdateInvoiceStatus(Invoice invoice)
    {
        var paid = GetPaidAmount(invoice);
        var refunded = GetRefundedAmount(invoice);
        var netPaid = paid - refunded;
        invoice.Status = refunded >= paid && refunded > 0
            ? "Refunded"
            : refunded > 0
                ? "PartiallyRefunded"
                : netPaid >= invoice.TotalAmount
                    ? "Paid"
                    : netPaid > 0
                        ? "PartiallyPaid"
                        : "Unpaid";
    }

    private static InvoiceResponse MapInvoice(Invoice invoice)
    {
        var paid = GetPaidAmount(invoice);
        var refunded = GetRefundedAmount(invoice);

        return new InvoiceResponse
        {
            InvoiceId = invoice.InvoiceId,
            InvoiceNumber = invoice.InvoiceNumber,
            EncounterId = invoice.EncounterId,
            PatientId = invoice.PatientId,
            PatientName = invoice.Patient.User.FullName,
            Status = invoice.Status,
            TotalAmount = invoice.TotalAmount,
            AmountPaid = paid,
            AmountRefunded = refunded,
            BalanceDue = Math.Max(0, invoice.TotalAmount - paid + refunded),
            CreatedAt = invoice.CreatedAt,
            Items = invoice.Items.Select(x => new InvoiceItemResponse
            {
                InvoiceItemId = x.InvoiceItemId,
                Description = x.Description,
                Quantity = x.Quantity,
                UnitPrice = x.UnitPrice,
                LineTotal = x.LineTotal
            }).ToList(),
            Payments = invoice.Payments.OrderByDescending(x => x.CreatedAt).Select(x => new PaymentResponse
            {
                PaymentId = x.PaymentId,
                Status = x.Status,
                Method = x.Method,
                ReferenceNumber = x.ReferenceNumber,
                Amount = x.Amount,
                AmountRefunded = GetSuccessfulAmount(x.Transactions, RefundType),
                CreatedAt = x.CreatedAt,
                Transactions = x.Transactions.OrderByDescending(t => t.CreatedAt).Select(t => new PaymentTransactionResponse
                {
                    TransactionId = t.TransactionId,
                    ProcessorUserId = t.ProcessorUserId,
                    TransactionType = t.TransactionType,
                    Status = t.Status,
                    Amount = t.Amount,
                    ReferenceNumber = t.ReferenceNumber,
                    Reason = t.Reason,
                    FailureMessage = t.FailureMessage,
                    CreatedAt = t.CreatedAt
                }).ToList()
            }).ToList()
        };
    }
}
