using backend.Data;
using backend.Dtos;
using backend.Models;
using backend.Services.Notification;
using Microsoft.EntityFrameworkCore;
using System.Data;

namespace backend.Services;

public class PharmacyService
{
    private readonly HospitalDbContext _context;

    private readonly INotificationService _notifications;

    public PharmacyService(HospitalDbContext context, INotificationService notifications)
    {
        _context = context;
        _notifications = notifications;
    }

    public Task<List<PharmacyPrescriptionDto>> GetQueueAsync() => BuildQueueAsync(null);

    /// <summary>
    /// Nhà thuốc quét QR nhận thuốc của bệnh nhân (HEALHUB-RX:mã, nhập tay mã cũng được).
    /// Trả các đơn còn thuốc chưa cấp của đúng lượt khám đó.
    /// </summary>
    public async Task<PharmacyPickupDto?> LookupPickupAsync(string? rawCode)
    {
        var code = backend.Services.Billing.BillingService.NormalizePaymentCode(rawCode);
        if (code == null)
            return null;

        var encounter = await _context.Encounters
            .AsNoTracking()
            .Include(e => e.Patient).ThenInclude(p => p.User)
            .Include(e => e.Appointment)
            .FirstOrDefaultAsync(e => e.PaymentCode == code);
        if (encounter == null)
            return null;

        var prescriptions = await BuildQueueAsync(encounter.EncounterId);
        var hasPrescription = await _context.Prescriptions.AnyAsync(p => p.EncounterId == encounter.EncounterId);
        var invoiceStatus = await _context.Invoices
            .Where(i => i.EncounterId == encounter.EncounterId)
            .Select(i => i.Status)
            .FirstOrDefaultAsync();
        var paymentStatus = invoiceStatus == null
            ? "NoInvoice"
            : backend.Services.Billing.BillingService.IsSettledForDispensing(invoiceStatus) ? "Paid" : "Unpaid";

        string? message = null;
        if (!hasPrescription)
            message = "Lượt khám này không có đơn thuốc.";
        else if (prescriptions.Count == 0)
            message = "Bệnh nhân đã nhận đủ thuốc của lượt khám này.";
        else if (paymentStatus != "Paid")
            message = "Hóa đơn chưa thanh toán. Mời bệnh nhân ra quầy thu ngân trước.";

        return new PharmacyPickupDto
        {
            EncounterId = encounter.EncounterId,
            PatientName = encounter.Patient.User.FullName,
            AppointmentCode = encounter.Appointment.AppointmentCode,
            PaymentStatus = paymentStatus,
            Message = message,
            Prescriptions = prescriptions
        };
    }

    /// <summary>Đơn còn thuốc chưa cấp; encounterId = null lấy toàn bộ hàng đợi.</summary>
    private async Task<List<PharmacyPrescriptionDto>> BuildQueueAsync(int? encounterId)
    {
        var query = _context.Prescriptions
            .Include(p => p.Patient).ThenInclude(p => p.User)
            .Include(p => p.PrescriptionItems).ThenInclude(i => i.Medicine)
            .Include(p => p.Dispensations).ThenInclude(d => d.Items)
            .Where(p => p.EncounterId != null);
        if (encounterId.HasValue)
            query = query.Where(p => p.EncounterId == encounterId.Value);

        var prescriptions = await query
            .OrderBy(p => p.PrescriptionDate)
            .ToListAsync();

        var encounterIds = prescriptions.Select(p => p.EncounterId!.Value).Distinct().ToList();
        var invoiceStatuses = await _context.Invoices
            .Where(i => encounterIds.Contains(i.EncounterId))
            .Select(i => new { i.EncounterId, i.Status })
            .ToDictionaryAsync(i => i.EncounterId, i => i.Status);

        return prescriptions.Select(p => new PharmacyPrescriptionDto
        {
            PrescriptionId = p.PrescriptionId,
            EncounterId = p.EncounterId!.Value,
            PrescriptionCode = p.PrescriptionCode,
            PatientName = p.Patient.User.FullName,
            PrescriptionDate = p.PrescriptionDate,
            PaymentStatus = !invoiceStatuses.TryGetValue(p.EncounterId!.Value, out var invoiceStatus)
                ? "NoInvoice"
                : backend.Services.Billing.BillingService.IsSettledForDispensing(invoiceStatus) ? "Paid" : "Unpaid",
            Items = p.PrescriptionItems.Select(i => new PharmacyPrescriptionItemDto
            {
                PrescriptionItemId = i.PrescriptionItemId,
                MedicineId = i.MedicineId,
                MedicineName = i.Medicine.MedicineName,
                Unit = i.Medicine.Unit,
                Quantity = i.Quantity,
                AlreadyDispensed = p.Dispensations
                    .Where(d => d.Status == "Completed")
                    .SelectMany(d => d.Items)
                    .Where(d => d.PrescriptionItemId == i.PrescriptionItemId)
                    .Sum(d => d.QuantityDispensed)
            }).Where(i => i.AlreadyDispensed < i.Quantity).ToList()
        }).Where(p => p.Items.Count > 0).ToList();
    }

    public async Task<List<PharmacyBatchDto>> GetFefoBatchesAsync(int medicineId)
    {
        var today = DateTime.UtcNow.Date;
        return await _context.MedicineBatches
            .Where(b => b.MedicineId == medicineId && b.IsActive &&
                        b.QuantityOnHand > 0 && b.ExpiryDate >= today)
            .OrderBy(b => b.ExpiryDate)
            .ThenBy(b => b.MedicineBatchId)
            .Select(b => new PharmacyBatchDto
            {
                MedicineBatchId = b.MedicineBatchId,
                BatchNumber = b.BatchNumber,
                ExpiryDate = b.ExpiryDate,
                QuantityOnHand = b.QuantityOnHand
            })
            .ToListAsync();
    }

    public async Task<List<PharmacyBatchDto>> GetBatchesAsync(int? medicineId = null)
    {
        var query = _context.MedicineBatches.AsQueryable();
        if (medicineId.HasValue)
            query = query.Where(b => b.MedicineId == medicineId.Value);

        return await query
            .OrderBy(b => b.ExpiryDate)
            .Select(b => new PharmacyBatchDto
            {
                MedicineBatchId = b.MedicineBatchId,
                BatchNumber = b.BatchNumber,
                ExpiryDate = b.ExpiryDate,
                QuantityOnHand = b.QuantityOnHand
            })
            .ToListAsync();
    }

    public async Task<(bool Success, string? Error, MedicineBatchResponseDto? Data)> CreateBatchAsync(
        int userId,
        CreateMedicineBatchDto dto)
    {
        if (dto.MedicineId <= 0 || string.IsNullOrWhiteSpace(dto.BatchNumber))
            return (false, "Thiếu thuốc hoặc số lô.", null);
        if (dto.ExpiryDate.Date <= DateTime.UtcNow.Date)
            return (false, "Ngày hết hạn lô phải sau hôm nay.", null);
        if (dto.OpeningQuantity < 0)
            return (false, "Số lượng nhập không được âm.", null);

        var medicine = await _context.Medicines.FirstOrDefaultAsync(m => m.MedicineId == dto.MedicineId);
        if (medicine == null || !medicine.IsActive)
            return (false, "Thuốc không tồn tại hoặc đã ngừng cung cấp.", null);

        var exists = await _context.MedicineBatches
            .AnyAsync(b => b.MedicineId == dto.MedicineId && b.BatchNumber == dto.BatchNumber);
        if (exists)
            return (false, "Số lô đã tồn tại cho thuốc này.", null);

        var batch = new MedicineBatch
        {
            MedicineId = dto.MedicineId,
            BatchNumber = dto.BatchNumber.Trim(),
            ExpiryDate = dto.ExpiryDate,
            CostPrice = dto.CostPrice,
            QuantityOnHand = dto.OpeningQuantity
        };
        _context.MedicineBatches.Add(batch);
        await _context.SaveChangesAsync();

        if (dto.OpeningQuantity > 0)
        {
            _context.StockTransactions.Add(new StockTransaction
            {
                MedicineBatchId = batch.MedicineBatchId,
                PerformedByUserId = userId,
                TransactionType = "IN",
                Quantity = dto.OpeningQuantity,
                Reason = "Nhập tồn đầu lô"
            });
            await _context.SaveChangesAsync();
        }

        return (true, null, new MedicineBatchResponseDto
        {
            MedicineBatchId = batch.MedicineBatchId,
            MedicineId = batch.MedicineId,
            BatchNumber = batch.BatchNumber,
            ExpiryDate = batch.ExpiryDate,
            CostPrice = batch.CostPrice,
            QuantityOnHand = batch.QuantityOnHand,
            IsActive = batch.IsActive,
            CreatedAt = batch.CreatedAt
        });
    }

    public async Task<(bool Success, string? Error)> AdjustStockAsync(
        int userId,
        AdjustStockDto dto)
    {
        await using var transaction = await _context.Database.BeginTransactionAsync(IsolationLevel.Serializable);
        try
        {
            if (!string.IsNullOrWhiteSpace(dto.IdempotencyKey))
            {
                var existing = await _context.StockTransactions
                    .AnyAsync(t => t.IdempotencyKey == dto.IdempotencyKey);
                if (existing) return (true, null);
            }

            var batch = await _context.MedicineBatches
                .FirstOrDefaultAsync(b => b.MedicineBatchId == dto.MedicineBatchId);
            if (batch == null) return (false, "Không tìm thấy lô thuốc.");

            var type = dto.TransactionType.Trim().ToUpperInvariant();
            if (type is not ("IN" or "OUT" or "ADJUSTMENT" or "RETURN"))
                return (false, "Loại giao dịch tồn không hợp lệ.");
            if (dto.Quantity <= 0)
                return (false, "Số lượng tồn phải lớn hơn 0.");

            if (type == "OUT" && batch.QuantityOnHand < dto.Quantity)
                return (false, "Tồn lô không đủ.");

            batch.QuantityOnHand = type switch
            {
                "IN" or "RETURN" => batch.QuantityOnHand + dto.Quantity,
                "OUT" => batch.QuantityOnHand - dto.Quantity,
                _ => dto.Quantity
            };

            _context.StockTransactions.Add(new StockTransaction
            {
                MedicineBatchId = batch.MedicineBatchId,
                PerformedByUserId = userId,
                TransactionType = type,
                Quantity = dto.Quantity,
                Reason = dto.Reason,
                IdempotencyKey = dto.IdempotencyKey
            });
            await _context.SaveChangesAsync();
            await transaction.CommitAsync();
            return (true, null);
        }
        catch (Exception ex) when (ex is DbUpdateException or InvalidOperationException)
        {
            await transaction.RollbackAsync();
            return (false, "Giao dịch tồn không thành công.");
        }
    }

    public async Task<(bool Success, string? Error, DispensationResponseDto? Data)> ConfirmAsync(
        int prescriptionId,
        int pharmacistUserId,
        ConfirmDispensationDto dto)
    {
        await using var transaction = await _context.Database.BeginTransactionAsync(IsolationLevel.Serializable);
        try
        {
            if (!dto.Items.Any())
                return (false, "Phải có ít nhất một dòng cấp phát.", null);

            if (!string.IsNullOrWhiteSpace(dto.IdempotencyKey))
            {
                var existing = await _context.Dispensations
                    .FirstOrDefaultAsync(d => d.IdempotencyKey == dto.IdempotencyKey);
                if (existing != null)
                    return (true, null, MapDispensation(existing));
            }

            var prescription = await _context.Prescriptions
                .Include(p => p.PrescriptionItems)
                .Include(p => p.Dispensations).ThenInclude(d => d.Items)
                .FirstOrDefaultAsync(p => p.PrescriptionId == prescriptionId);

            if (prescription == null)
                return (false, "Không tìm thấy đơn thuốc.", null);
            if (prescription.EncounterId == null)
                return (false, "Đơn thuốc chưa gắn Encounter.", null);

            // Quy trình: bệnh nhân thanh toán tại quầy thu ngân rồi mới xuống nhà thuốc nhận thuốc.
            var invoiceStatus = await _context.Invoices
                .Where(i => i.EncounterId == prescription.EncounterId.Value)
                .Select(i => i.Status)
                .FirstOrDefaultAsync();
            if (!backend.Services.Billing.BillingService.IsSettledForDispensing(invoiceStatus))
                return (false, "Đơn thuốc chưa được thanh toán. Mời bệnh nhân đến quầy thu ngân trước khi nhận thuốc.", null);

            var dispensation = new Dispensation
            {
                PrescriptionId = prescriptionId,
                EncounterId = prescription.EncounterId.Value,
                PharmacistUserId = pharmacistUserId,
                Status = "Draft",
                IdempotencyKey = dto.IdempotencyKey
            };
            _context.Dispensations.Add(dispensation);
            await _context.SaveChangesAsync();

            foreach (var input in dto.Items)
            {
                if (input.QuantityDispensed <= 0)
                    throw new InvalidOperationException("Số lượng cấp phát phải lớn hơn 0.");

                var prescriptionItem = prescription.PrescriptionItems
                    .FirstOrDefault(i => i.PrescriptionItemId == input.PrescriptionItemId);
                if (prescriptionItem == null)
                    throw new InvalidOperationException("Dòng thuốc không thuộc đơn này.");

                var alreadyDispensed = prescription.Dispensations
                    .Where(d => d.Status == "Completed")
                    .SelectMany(d => d.Items)
                    .Where(i => i.PrescriptionItemId == input.PrescriptionItemId)
                    .Sum(i => i.QuantityDispensed);
                if (alreadyDispensed + input.QuantityDispensed > prescriptionItem.Quantity)
                    throw new InvalidOperationException("Tổng cấp phát vượt quá số lượng kê.");

                var batch = await _context.MedicineBatches
                    .FirstOrDefaultAsync(b => b.MedicineBatchId == input.MedicineBatchId);
                if (batch == null)
                    throw new KeyNotFoundException("Không tìm thấy lô thuốc.");
                if (!batch.IsActive)
                    throw new InvalidOperationException("Lô thuốc đã ngừng sử dụng.");
                if (batch.MedicineId != prescriptionItem.MedicineId)
                    throw new InvalidOperationException("Lô thuốc không khớp loại thuốc được kê.");
                if (batch.ExpiryDate.Date < DateTime.UtcNow.Date)
                    throw new InvalidOperationException("Không cấp phát lô thuốc đã hết hạn.");
                var eligibleBatches = await _context.MedicineBatches
                    .Where(b => b.MedicineId == prescriptionItem.MedicineId &&
                                b.IsActive &&
                                b.ExpiryDate.Date >= DateTime.UtcNow.Date)
                    .OrderBy(b => b.ExpiryDate)
                    .ThenBy(b => b.MedicineBatchId)
                    .ToListAsync();
                var earliestAvailableBatch = eligibleBatches
                    .FirstOrDefault(b => b.QuantityOnHand > 0);
                if (earliestAvailableBatch?.MedicineBatchId != batch.MedicineBatchId)
                    throw new InvalidOperationException("Phải cấp phát theo thứ tự FEFO: dùng lô còn hạn sớm nhất trước.");
                if (batch.QuantityOnHand < input.QuantityDispensed)
                    throw new InvalidOperationException($"Lô {batch.BatchNumber} không đủ tồn.");

                var item = new DispensationItem
                {
                    Dispensation = dispensation,
                    PrescriptionItemId = input.PrescriptionItemId,
                    MedicineBatchId = batch.MedicineBatchId,
                    QuantityPrescribed = prescriptionItem.Quantity,
                    QuantityDispensed = input.QuantityDispensed,
                    UnitPrice = await _context.Medicines
                        .Where(m => m.MedicineId == batch.MedicineId)
                        .Select(m => m.Price ?? 0)
                        .FirstAsync()
                };
                _context.DispensationItems.Add(item);
                await _context.SaveChangesAsync();

                batch.QuantityOnHand -= input.QuantityDispensed;
                _context.StockTransactions.Add(new StockTransaction
                {
                    MedicineBatchId = batch.MedicineBatchId,
                    PerformedByUserId = pharmacistUserId,
                    DispensationItemId = item.DispensationItemId,
                    TransactionType = "OUT",
                    Quantity = input.QuantityDispensed,
                    Reason = $"Cấp phát đơn {prescription.PrescriptionCode}",
                    IdempotencyKey = dto.IdempotencyKey == null
                        ? null
                        : $"{dto.IdempotencyKey}:item:{item.DispensationItemId}"
                });
            }

            dispensation.Status = "Completed";
            dispensation.CompletedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();
            await transaction.CommitAsync();
            await _notifications.TryNotifyPatientAsync(
                _context,
                prescription.PatientId,
                "Thuốc đã được cấp phát",
                $"Đơn thuốc {prescription.PrescriptionCode} đã được nhà thuốc cấp phát.",
                "PRESCRIPTION",
                prescription.PrescriptionId);
            return (true, null, MapDispensation(dispensation));
        }
        catch (DbUpdateException ex) when (ex.InnerException?.Message.Contains("IdempotencyKey") == true)
        {
            await transaction.RollbackAsync();
            return (false, "Yêu cầu cấp phát trùng hoặc đã được xử lý.", null);
        }
        catch (Exception ex) when (ex is InvalidOperationException or KeyNotFoundException)
        {
            await transaction.RollbackAsync();
            return (false, ex.Message, null);
        }
    }

    private static DispensationResponseDto MapDispensation(Dispensation dispensation) =>
        new()
        {
            DispensationId = dispensation.DispensationId,
            PrescriptionId = dispensation.PrescriptionId,
            EncounterId = dispensation.EncounterId,
            PharmacistUserId = dispensation.PharmacistUserId,
            Status = dispensation.Status,
            IdempotencyKey = dispensation.IdempotencyKey,
            CreatedAt = dispensation.CreatedAt,
            CompletedAt = dispensation.CompletedAt,
            CancelledAt = dispensation.CancelledAt
        };
}
