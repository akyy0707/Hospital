using System.Data;
using System.Security.Cryptography;
using System.Text.RegularExpressions;
using backend.DTOs.Billing;
using backend.Models;
using backend.Services.Notification;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace backend.Services.Billing;

/// <summary>
/// Luồng thanh toán tại quầy: bệnh nhân xuất trình mã thanh toán, thu ngân quét để mở hóa đơn,
/// bệnh nhân trả tiền mặt hoặc chuyển khoản QR qua SePay (webhook tự ghi nhận).
/// </summary>
public partial class BillingService
{
    /// <summary>Tiền tố trong QR mã thanh toán để phân biệt với QR check-in.</summary>
    public const string PaymentCodeQrPrefix = "HEALHUB-PAY:";

    /// <summary>Tiền tố QR nhận thuốc. Dùng chung mã với thanh toán của lượt khám, khác tiền tố để phân biệt quầy.</summary>
    public const string PickupCodeQrPrefix = "HEALHUB-RX:";

    private const string BankTransferMethod = "BANK_TRANSFER";
    private const string PaymentCodeAlphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private const int PaymentCodeLength = 10;

    private static readonly Regex InvoiceReferencePattern =
        new(@"INV(\d{8})([0-9A-F]{8})", RegexOptions.Compiled | RegexOptions.CultureInvariant);

    private readonly SepayOptions _sepay = new();

    public BillingService(
        backend.Data.HospitalDbContext context,
        INotificationService notifications,
        IOptions<SepayOptions> sepayOptions)
        : this(context, notifications)
    {
        _sepay = sepayOptions.Value ?? new SepayOptions();
    }

    // =====================================================
    // MÃ THANH TOÁN CỦA BỆNH NHÂN
    // =====================================================

    /// <summary>Lấy (hoặc sinh lần đầu) mã thanh toán cho lượt khám của bệnh nhân đang đăng nhập.</summary>
    public async Task<PaymentCodeResponse?> GetOrCreatePaymentCodeAsync(int userId, int encounterId)
    {
        var encounter = await _context.Encounters
            .FirstOrDefaultAsync(x =>
                x.EncounterId == encounterId &&
                x.Patient.UserId == userId);
        if (encounter == null)
            return null;

        if (string.IsNullOrEmpty(encounter.PaymentCode))
        {
            for (var attempt = 0; attempt < 5; attempt++)
            {
                var candidate = GeneratePaymentCode();
                if (await _context.Encounters.AnyAsync(x => x.PaymentCode == candidate))
                    continue;

                encounter.PaymentCode = candidate;
                try
                {
                    await _context.SaveChangesAsync();
                    break;
                }
                catch (DbUpdateException)
                {
                    // Trùng mã do ghi đồng thời: thử lại với mã khác.
                    encounter.PaymentCode = null;
                }
            }

            if (string.IsNullOrEmpty(encounter.PaymentCode))
                throw new InvalidOperationException("Không tạo được mã thanh toán, vui lòng thử lại.");
        }

        return new PaymentCodeResponse
        {
            EncounterId = encounter.EncounterId,
            PaymentCode = encounter.PaymentCode
        };
    }

    // =====================================================
    // MÃ NHẬN THUỐC (SAU KHI THANH TOÁN)
    // =====================================================

    /// <summary>
    /// Trạng thái nhận thuốc của lượt khám cho bệnh nhân đang đăng nhập.
    /// Chỉ trả mã khi hóa đơn đã thanh toán và còn thuốc chưa nhận.
    /// </summary>
    public async Task<MedicinePickupResponse?> GetMedicinePickupAsync(int userId, int encounterId)
    {
        var encounter = await _context.Encounters
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.EncounterId == encounterId && x.Patient.UserId == userId);
        if (encounter == null)
            return null;

        var (prescribed, dispensed) = await GetMedicineProgressAsync(encounter.EncounterId, encounter.AppointmentId);
        var response = new MedicinePickupResponse
        {
            EncounterId = encounter.EncounterId,
            PrescribedQuantity = prescribed,
            DispensedQuantity = dispensed
        };

        if (prescribed == 0)
            return response;

        if (dispensed >= prescribed)
        {
            response.Status = "Collected";
            return response;
        }

        var invoiceStatus = await _context.Invoices
            .Where(x => x.EncounterId == encounter.EncounterId)
            .Select(x => x.Status)
            .FirstOrDefaultAsync();
        if (!IsSettledForDispensing(invoiceStatus))
        {
            response.Status = "Unpaid";
            return response;
        }

        var code = await GetOrCreatePaymentCodeAsync(userId, encounter.EncounterId);
        response.Status = "Ready";
        response.PickupCode = code?.PaymentCode;
        return response;
    }

    /// <summary>Tổng số lượng thuốc đã kê và đã cấp (chỉ tính lần cấp Completed) của lượt khám.</summary>
    private async Task<(int Prescribed, int Dispensed)> GetMedicineProgressAsync(int encounterId, int appointmentId)
    {
        var items = PrescriptionItemsOf(encounterId, appointmentId);
        var prescribed = await items.SumAsync(x => (int?)x.Quantity) ?? 0;
        var dispensed = await _context.DispensationItems
            .Where(x => x.Dispensation.Status == "Completed" &&
                        items.Select(i => i.PrescriptionItemId).Contains(x.PrescriptionItemId))
            .SumAsync(x => (int?)x.QuantityDispensed) ?? 0;
        return (prescribed, dispensed);
    }

    // =====================================================
    // THU NGÂN QUÉT MÃ
    // =====================================================

    /// <summary>Tra cứu lượt khám theo mã thanh toán (chấp nhận cả nội dung QR có tiền tố).</summary>
    public async Task<BillingLookupResponse?> LookupByPaymentCodeAsync(string? rawCode)
    {
        var code = NormalizePaymentCode(rawCode);
        if (code == null)
            return null;

        var encounter = await _context.Encounters
            .AsNoTracking()
            .Include(x => x.Patient).ThenInclude(x => x.User)
            .Include(x => x.Appointment)
            .FirstOrDefaultAsync(x => x.PaymentCode == code);
        if (encounter == null)
            return null;

        var invoice = await GetInvoiceByEncounterAsync(encounter.EncounterId);
        var blockingReason = invoice == null
            ? await GetInvoiceBlockingReasonAsync(encounter)
            : null;

        return new BillingLookupResponse
        {
            EncounterId = encounter.EncounterId,
            AppointmentCode = encounter.Appointment.AppointmentCode,
            AppointmentDate = encounter.Appointment.AppointmentDate,
            PatientName = encounter.Patient.User.FullName,
            EncounterStatus = encounter.Status,
            Invoice = invoice,
            CanCreateInvoice = invoice == null && blockingReason == null,
            BlockingReason = blockingReason
        };
    }

    /// <summary>Lý do chưa thể lập hóa đơn cho lượt khám; null nếu lập được.</summary>
    private async Task<string?> GetInvoiceBlockingReasonAsync(Encounter encounter)
    {
        if (encounter.Status != "Closed")
            return "Lượt khám chưa kết thúc. Bệnh nhân cần hoàn tất khám với bác sĩ trước khi thanh toán.";

        var hasServiceCharge = await _context.Appointments.AnyAsync(a =>
            a.AppointmentId == encounter.AppointmentId &&
            a.Service != null &&
            a.Service.Price > 0);
        var hasMedicineCharge = await PrescriptionItemsOf(encounter.EncounterId, encounter.AppointmentId).AnyAsync();
        if (!hasServiceCharge && !hasMedicineCharge)
            return "Lượt khám không phát sinh khoản phí nào.";

        return null;
    }

    // =====================================================
    // CHUYỂN KHOẢN QR (SEPAY)
    // =====================================================

    /// <summary>Trạng thái cấu hình thanh toán chuyển khoản (không chứa thông tin nhạy cảm).</summary>
    public PaymentConfigResponse GetPaymentConfig() => new()
    {
        BankTransferEnabled = _sepay.IsBankTransferConfigured,
        AutoConfirmEnabled = _sepay.IsBankTransferConfigured && !string.IsNullOrWhiteSpace(_sepay.WebhookApiKey)
    };

    /// <summary>Thông tin QR chuyển khoản cho hóa đơn (thu ngân).</summary>
    public async Task<BankTransferResponse?> GetBankTransferAsync(int invoiceId)
    {
        var invoice = await InvoiceQuery().AsNoTracking().FirstOrDefaultAsync(x => x.InvoiceId == invoiceId);
        return invoice == null ? null : BuildBankTransfer(invoice);
    }

    /// <summary>Thông tin QR chuyển khoản cho hóa đơn của chính bệnh nhân.</summary>
    public async Task<BankTransferResponse?> GetPatientBankTransferAsync(int userId, int invoiceId)
    {
        var invoice = await InvoiceQuery()
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.InvoiceId == invoiceId && x.Patient.UserId == userId);
        return invoice == null ? null : BuildBankTransfer(invoice);
    }

    private BankTransferResponse BuildBankTransfer(Invoice invoice)
    {
        if (!_sepay.IsBankTransferConfigured)
            throw new InvalidOperationException(
                "Chưa cấu hình tài khoản nhận chuyển khoản (Sepay:BankCode, Sepay:AccountNumber).");

        var balance = GetBalanceDue(invoice);
        if (balance <= 0)
            throw new InvalidOperationException("Hóa đơn đã được thanh toán đủ.");

        var amount = decimal.Ceiling(balance);
        var content = ToTransferReference(invoice.InvoiceNumber);
        var query = new Dictionary<string, string>
        {
            ["acc"] = _sepay.AccountNumber,
            ["bank"] = _sepay.BankCode,
            ["amount"] = amount.ToString("0", System.Globalization.CultureInfo.InvariantCulture),
            ["des"] = content,
            ["template"] = "compact"
        };
        if (!string.IsNullOrWhiteSpace(_sepay.AccountName))
        {
            query["showinfo"] = "true";
            query["holder"] = _sepay.AccountName;
        }

        var url = _sepay.QrBaseUrl.TrimEnd('?') + "?" + string.Join("&",
            query.Select(kv => $"{kv.Key}={Uri.EscapeDataString(kv.Value)}"));

        return new BankTransferResponse
        {
            InvoiceId = invoice.InvoiceId,
            InvoiceNumber = invoice.InvoiceNumber,
            Amount = amount,
            TransferContent = content,
            BankCode = _sepay.BankCode,
            AccountNumber = _sepay.AccountNumber,
            AccountName = _sepay.AccountName,
            QrImageUrl = url
        };
    }

    /// <summary>Kiểm tra header Authorization: "Apikey &lt;key&gt;" của webhook SePay.</summary>
    public bool IsValidSepayAuthorization(string? authorizationHeader)
    {
        if (string.IsNullOrWhiteSpace(_sepay.WebhookApiKey) || string.IsNullOrWhiteSpace(authorizationHeader))
            return false;

        var header = authorizationHeader.Trim();
        const string scheme = "Apikey ";
        if (!header.StartsWith(scheme, StringComparison.OrdinalIgnoreCase))
            return false;

        var provided = System.Text.Encoding.UTF8.GetBytes(header[scheme.Length..].Trim());
        var expected = System.Text.Encoding.UTF8.GetBytes(_sepay.WebhookApiKey.Trim());
        return CryptographicOperations.FixedTimeEquals(provided, expected);
    }

    /// <summary>
    /// Ghi nhận giao dịch chuyển khoản vào hóa đơn. Chống trùng theo id giao dịch SePay
    /// (lưu vào IdempotencyKey, cột này có unique index).
    /// </summary>
    public async Task<SepayWebhookOutcome> ApplySepayWebhookAsync(SepayWebhookRequest request)
    {
        if (request.Id <= 0 ||
            !string.Equals(request.TransferType, "in", StringComparison.OrdinalIgnoreCase) ||
            request.TransferAmount <= 0)
            return SepayWebhookOutcome.Ignored;

        var idempotencyKey = $"SEPAY-{request.Id}";
        if (await _context.PaymentTransactions.AnyAsync(x => x.IdempotencyKey == idempotencyKey))
            return SepayWebhookOutcome.Duplicate;

        await using var transaction = await _context.Database
            .BeginTransactionAsync(IsolationLevel.Serializable);

        var invoiceId = await FindInvoiceIdForTransferAsync(request.Code, request.Content);
        if (invoiceId == null)
            return SepayWebhookOutcome.UnmatchedInvoice;

        var invoice = await InvoiceQuery().FirstAsync(x => x.InvoiceId == invoiceId);

        var now = DateTime.UtcNow;
        var reference = NormalizeOptionalText(request.ReferenceCode, 100) ?? idempotencyKey;
        var payment = new Payment
        {
            InvoiceId = invoice.InvoiceId,
            ReceiverUserId = null,
            Status = Succeeded,
            Method = BankTransferMethod,
            ReferenceNumber = reference,
            Amount = request.TransferAmount,
            CreatedAt = now
        };
        payment.Transactions.Add(new PaymentTransaction
        {
            // Webhook không có người thao tác; ghi theo thu ngân đã lập hóa đơn.
            ProcessorUserId = invoice.CashierUserId,
            TransactionType = PaymentType,
            Status = Succeeded,
            IdempotencyKey = idempotencyKey,
            ReferenceNumber = reference,
            Reason = NormalizeOptionalText($"SePay {request.Gateway} · {request.Content}", 500),
            Amount = request.TransferAmount,
            CreatedAt = now
        });
        invoice.Payments.Add(payment);

        try
        {
            await _context.SaveChangesAsync();
            UpdateInvoiceStatus(invoice);
            await _context.SaveChangesAsync();
            await transaction.CommitAsync();
        }
        catch (DbUpdateException)
        {
            // Hai webhook cùng id tới đồng thời: bản ghi kia đã thắng unique index.
            if (await IsDuplicateAfterRaceAsync(idempotencyKey))
                return SepayWebhookOutcome.Duplicate;
            throw;
        }

        var balance = GetBalanceDue(invoice);
        var message = balance <= 0
            ? $"Đã nhận {request.TransferAmount:N0}đ chuyển khoản. Hóa đơn {invoice.InvoiceNumber} đã thanh toán đủ." +
                await PharmacyHintAsync(invoice)
            : $"Đã nhận {request.TransferAmount:N0}đ chuyển khoản. Hóa đơn {invoice.InvoiceNumber} còn {balance:N0}đ.";
        await _notifications.TryNotifyPatientAsync(
            _context, invoice.PatientId, "Thanh toán chuyển khoản thành công", message, "BILLING", invoice.InvoiceId);
        await _notifications.TryNotifyUserAsync(
            invoice.CashierUserId, "Đã nhận chuyển khoản", message, "BILLING", invoice.InvoiceId);

        return SepayWebhookOutcome.Recorded;
    }

    /// <summary>
    /// Tìm hóa đơn có số (đã bỏ dấu gạch) xuất hiện trong mã/nội dung chuyển khoản.
    /// Ngân hàng có thể chèn khoảng trắng hoặc ký tự lạ nên so trên chuỗi chỉ còn chữ và số.
    /// </summary>
    private async Task<int?> FindInvoiceIdForTransferAsync(string? code, string? content)
    {
        var exact = FindInvoiceNumber(code) ?? FindInvoiceNumber(content);
        if (exact != null)
        {
            var id = await _context.Invoices
                .Where(x => x.InvoiceNumber == exact)
                .Select(x => (int?)x.InvoiceId)
                .FirstOrDefaultAsync();
            if (id != null)
                return id;
        }

        var haystack = CompactReference($"{code} {content}");
        if (haystack.Length < 6)
            return null;

        // Số hóa đơn không theo mẫu chuẩn (ví dụ dữ liệu seed): so khớp chứa, ưu tiên số dài nhất.
        var candidates = await _context.Invoices
            .Where(x => haystack.Contains(x.InvoiceNumber.Replace("-", "").ToUpper()))
            .Select(x => new { x.InvoiceId, x.InvoiceNumber })
            .ToListAsync();

        return candidates
            .OrderByDescending(x => x.InvoiceNumber.Length)
            .Select(x => (int?)x.InvoiceId)
            .FirstOrDefault();
    }

    private static string CompactReference(string text) =>
        Regex.Replace(text.ToUpperInvariant(), "[^A-Z0-9]", string.Empty);

    private async Task<bool> IsDuplicateAfterRaceAsync(string idempotencyKey)
    {
        _context.ChangeTracker.Clear();
        return await _context.PaymentTransactions.AnyAsync(x => x.IdempotencyKey == idempotencyKey);
    }

    // =====================================================
    // HELPERS
    // =====================================================

    /// <summary>Các dòng thuốc được kê trong lượt khám (theo Encounter hoặc bệnh án của lịch hẹn).</summary>
    private IQueryable<PrescriptionItem> PrescriptionItemsOf(int encounterId, int appointmentId) =>
        _context.PrescriptionItems.Where(i =>
            i.Prescription.EncounterId == encounterId ||
            i.Prescription.MedicalRecord.AppointmentId == appointmentId);

    /// <summary>Trạng thái hóa đơn cho phép nhà thuốc cấp thuốc.</summary>
    public static bool IsSettledForDispensing(string? invoiceStatus) =>
        invoiceStatus is "Paid" or "PartiallyRefunded";

    /// <summary>Nhắc bệnh nhân xuống nhà thuốc khi hóa đơn đã trả đủ và có thuốc.</summary>
    private async Task<string> PharmacyHintAsync(Invoice invoice)
    {
        if (GetBalanceDue(invoice) > 0)
            return string.Empty;

        var hasMedicine = invoice.Items.Any(x => x.PrescriptionItemId != null) ||
            await _context.InvoiceItems.AnyAsync(x => x.InvoiceId == invoice.InvoiceId && x.PrescriptionItemId != null);
        return hasMedicine ? " Mời bạn đến nhà thuốc nhận thuốc." : string.Empty;
    }

    /// <summary>Nội dung chuyển khoản: số hóa đơn bỏ dấu gạch, ví dụ INV20261203A1B2C3D4.</summary>
    public static string ToTransferReference(string invoiceNumber) =>
        CompactReference(invoiceNumber);

    /// <summary>Tìm số hóa đơn trong nội dung chuyển khoản (ngân hàng có thể chèn khoảng trắng/ký tự lạ).</summary>
    public static string? FindInvoiceNumber(string? text)
    {
        if (string.IsNullOrWhiteSpace(text))
            return null;

        var match = InvoiceReferencePattern.Match(CompactReference(text));
        return match.Success
            ? $"INV-{match.Groups[1].Value}-{match.Groups[2].Value}"
            : null;
    }

    /// <summary>Chuẩn hóa mã thanh toán / mã nhận thuốc (chấp nhận nội dung QR có tiền tố).</summary>
    public static string? NormalizePaymentCode(string? raw)
    {
        if (string.IsNullOrWhiteSpace(raw))
            return null;

        var value = raw.Trim();
        if (value.StartsWith(PaymentCodeQrPrefix, StringComparison.OrdinalIgnoreCase))
            value = value[PaymentCodeQrPrefix.Length..];
        else if (value.StartsWith(PickupCodeQrPrefix, StringComparison.OrdinalIgnoreCase))
            value = value[PickupCodeQrPrefix.Length..];

        value = Regex.Replace(value.ToUpperInvariant(), "[^A-Z0-9]", string.Empty);
        return value.Length == PaymentCodeLength ? value : null;
    }

    private static string GeneratePaymentCode()
    {
        Span<char> chars = stackalloc char[PaymentCodeLength];
        for (var i = 0; i < chars.Length; i++)
            chars[i] = PaymentCodeAlphabet[RandomNumberGenerator.GetInt32(PaymentCodeAlphabet.Length)];
        return new string(chars);
    }
}
