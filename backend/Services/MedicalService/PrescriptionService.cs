using backend.Data;
using backend.Dtos;
using backend.Models;
using Microsoft.EntityFrameworkCore;

namespace backend.Services;

public class PrescriptionService
{
    private readonly HospitalDbContext _context;

    public PrescriptionService(HospitalDbContext context)
    {
        _context = context;
    }

    // Sinh mã đơn thuốc dạng DT-yyyyMMdd-xxxx (xxxx tăng dần trong ngày)
    private async Task<string> GeneratePrescriptionCodeAsync()
    {
        var today = DateTime.Now.ToString("yyyyMMdd");
        var prefix = $"DT-{today}-";

        var countToday = await _context.Prescriptions
            .CountAsync(p => p.PrescriptionCode.StartsWith(prefix));

        return $"{prefix}{(countToday + 1):D4}";
    }

    // Tạo đơn thuốc mới (kèm danh sách thuốc ngay khi tạo)
    public async Task<(bool Success, string? Error, PrescriptionDetailDto? Data)> CreateAsync(CreatePrescriptionDto dto)
    {
        var record = await _context.MedicalRecords
            .FirstOrDefaultAsync(m => m.MedicalRecordId == dto.MedicalRecordId);

        if (record == null)
            return (false, "Không tìm thấy bệnh án.", null);

        if (record.Status == "Signed")
            return (false, "Lượt khám đã kết thúc, không thể kê thêm đơn thuốc.", null);

        if (dto.Items == null || dto.Items.Count == 0)
            return (false, "Đơn thuốc phải có ít nhất 1 loại thuốc.", null);

        if (dto.Items.GroupBy(item => item.MedicineId).Any(group => group.Count() > 1))
            return (false, "Mỗi loại thuốc chỉ được xuất hiện một lần trong đơn.", null);

        // Kiểm tra toàn bộ thuốc trong đơn có tồn tại & đang active
        var medicineIds = dto.Items.Select(i => i.MedicineId).Distinct().ToList();
        var medicines = await _context.Medicines
            .Where(m => medicineIds.Contains(m.MedicineId))
            .ToListAsync();

        if (medicines.Count != medicineIds.Count)
            return (false, "Có thuốc trong đơn không tồn tại.", null);

        var inactive = medicines.Where(m => !m.IsActive).Select(m => m.MedicineName).ToList();
        if (inactive.Count > 0)
            return (false, $"Thuốc đã ngừng cung cấp: {string.Join(", ", inactive)}", null);

        foreach (var item in dto.Items)
        {
            if (item.Quantity <= 0)
                return (false, "Số lượng thuốc phải lớn hơn 0.", null);
        }

        var prescription = new Prescription
        {
            MedicalRecordId = record.MedicalRecordId,
            DoctorId = record.DoctorId,
            PatientId = record.PatientId,
            EncounterId = record.EncounterId,
            PrescriptionCode = await GeneratePrescriptionCodeAsync(),
            PrescriptionDate = DateTime.Now,
            Note = dto.Note
        };

        foreach (var item in dto.Items)
        {
            prescription.PrescriptionItems.Add(new PrescriptionItem
            {
                MedicineId = item.MedicineId,
                Quantity = item.Quantity,
                Dosage = item.Dosage,
                Frequency = item.Frequency,
                Duration = item.Duration,
                Instruction = item.Instruction
            });
        }

        _context.Prescriptions.Add(prescription);
        await _context.SaveChangesAsync();

        return (true, null, await GetByIdAsync(prescription.PrescriptionId));
    }

    // Xem chi tiết đơn thuốc
    public async Task<PrescriptionDetailDto?> GetByIdAsync(int id)
    {
        var prescription = await _context.Prescriptions
            .Include(p => p.Doctor).ThenInclude(d => d.User)
            .Include(p => p.Patient).ThenInclude(pa => pa.User)
            .Include(p => p.PrescriptionItems).ThenInclude(pi => pi.Medicine)
            .FirstOrDefaultAsync(p => p.PrescriptionId == id);

        if (prescription == null) return null;

        return new PrescriptionDetailDto
        {
            PrescriptionId = prescription.PrescriptionId,
            MedicalRecordId = prescription.MedicalRecordId,
            DoctorId = prescription.DoctorId,
            DoctorName = prescription.Doctor.User.FullName,
            PatientId = prescription.PatientId,
            PatientName = prescription.Patient.User.FullName,
            PrescriptionCode = prescription.PrescriptionCode,
            PrescriptionDate = prescription.PrescriptionDate,
            Note = prescription.Note,
            Items = prescription.PrescriptionItems.Select(pi => new PrescriptionItemDto
            {
                PrescriptionItemId = pi.PrescriptionItemId,
                MedicineId = pi.MedicineId,
                MedicineName = pi.Medicine.MedicineName,
                Unit = pi.Medicine.Unit,
                Quantity = pi.Quantity,
                Dosage = pi.Dosage,
                Frequency = pi.Frequency,
                Duration = pi.Duration,
                Instruction = pi.Instruction
            }).ToList()
        };
    }

    // Danh sách đơn thuốc theo bệnh án
    public async Task<List<PrescriptionSummaryDto>> GetByMedicalRecordAsync(int medicalRecordId)
    {
        return await _context.Prescriptions
            .Include(p => p.PrescriptionItems)
            .Where(p => p.MedicalRecordId == medicalRecordId)
            .OrderByDescending(p => p.PrescriptionDate)
            .Select(p => new PrescriptionSummaryDto
            {
                PrescriptionId = p.PrescriptionId,
                MedicalRecordId = p.MedicalRecordId,
                PrescriptionCode = p.PrescriptionCode,
                PrescriptionDate = p.PrescriptionDate,
                ItemCount = p.PrescriptionItems.Count
            })
            .ToListAsync();
    }

    // Danh sách đơn thuốc theo bệnh nhân (bệnh nhân xem lại các đơn của mình)
    public async Task<List<PrescriptionSummaryDto>> GetByPatientAsync(int patientId)
    {
        return await _context.Prescriptions
            .Include(p => p.PrescriptionItems)
            .Where(p => p.PatientId == patientId)
            .OrderByDescending(p => p.PrescriptionDate)
            .Select(p => new PrescriptionSummaryDto
            {
                PrescriptionId = p.PrescriptionId,
                MedicalRecordId = p.MedicalRecordId,
                PrescriptionCode = p.PrescriptionCode,
                PrescriptionDate = p.PrescriptionDate,
                ItemCount = p.PrescriptionItems.Count
            })
            .ToListAsync();
    }

    private async Task<string?> GetLockErrorAsync(int prescriptionId)
    {
        var dispensed = await _context.Dispensations.AnyAsync(d =>
            d.PrescriptionId == prescriptionId && d.Status != "Cancelled");
        if (dispensed)
            return "Đơn thuốc đã được nhà thuốc xử lý, không thể chỉnh sửa.";

        // Sau khi kết thúc khám, đơn đã vào hóa đơn: sửa đơn sẽ làm lệch số tiền đã thu.
        var signed = await _context.Prescriptions.AnyAsync(p =>
            p.PrescriptionId == prescriptionId && p.MedicalRecord.Status == "Signed");
        return signed
            ? "Lượt khám đã kết thúc, không thể chỉnh sửa đơn thuốc."
            : null;
    }
    // Thêm 1 thuốc vào đơn đã có
    public async Task<(bool Success, string? Error, PrescriptionDetailDto? Data)> AddItemAsync(int prescriptionId, AddPrescriptionItemDto dto)
    {
        var prescription = await _context.Prescriptions
            .Include(p => p.PrescriptionItems)
            .FirstOrDefaultAsync(p => p.PrescriptionId == prescriptionId);

        if (prescription == null)
            return (false, "Không tìm thấy đơn thuốc.", null);

        var lockError = await GetLockErrorAsync(prescriptionId);
        if (lockError != null)
            return (false, lockError, null);

        if (dto.Quantity <= 0)
            return (false, "Số lượng thuốc phải lớn hơn 0.", null);

        var medicine = await _context.Medicines.FirstOrDefaultAsync(m => m.MedicineId == dto.MedicineId);
        if (medicine == null)
            return (false, "Không tìm thấy thuốc.", null);

        if (!medicine.IsActive)
            return (false, "Thuốc này đã ngừng cung cấp.", null);

        if (prescription.PrescriptionItems.Any(pi => pi.MedicineId == dto.MedicineId))
            return (false, "Thuốc này đã có trong đơn, hãy cập nhật số lượng thay vì thêm mới.", null);

        _context.PrescriptionItems.Add(new PrescriptionItem
        {
            PrescriptionId = prescriptionId,
            MedicineId = dto.MedicineId,
            Quantity = dto.Quantity,
            Dosage = dto.Dosage,
            Frequency = dto.Frequency,
            Duration = dto.Duration,
            Instruction = dto.Instruction
        });

        await _context.SaveChangesAsync();

        return (true, null, await GetByIdAsync(prescriptionId));
    }

    // Cập nhật số lượng / liều dùng của 1 dòng thuốc trong đơn
    public async Task<(bool Success, string? Error, PrescriptionDetailDto? Data)> UpdateItemAsync(int prescriptionId, int itemId, UpdatePrescriptionItemDto dto)
    {
        var item = await _context.PrescriptionItems
            .FirstOrDefaultAsync(pi => pi.PrescriptionItemId == itemId && pi.PrescriptionId == prescriptionId);

        if (item == null)
            return (false, "Không tìm thấy thuốc trong đơn.", null);

        var lockError = await GetLockErrorAsync(prescriptionId);
        if (lockError != null)
            return (false, lockError, null);

        if (dto.Quantity <= 0)
            return (false, "Số lượng thuốc phải lớn hơn 0.", null);

        item.Quantity = dto.Quantity;
        item.Dosage = dto.Dosage;
        item.Frequency = dto.Frequency;
        item.Duration = dto.Duration;
        item.Instruction = dto.Instruction;

        await _context.SaveChangesAsync();

        return (true, null, await GetByIdAsync(prescriptionId));
    }

    // Xóa 1 thuốc khỏi đơn
    public async Task<(bool Success, string? Error, PrescriptionDetailDto? Data)> RemoveItemAsync(int prescriptionId, int itemId)
    {
        var prescription = await _context.Prescriptions
            .Include(p => p.PrescriptionItems)
            .FirstOrDefaultAsync(p => p.PrescriptionId == prescriptionId);

        if (prescription == null)
            return (false, "Không tìm thấy đơn thuốc.", null);

        var item = prescription.PrescriptionItems.FirstOrDefault(pi => pi.PrescriptionItemId == itemId);
        if (item == null)
            return (false, "Không tìm thấy thuốc trong đơn.", null);

        var lockError = await GetLockErrorAsync(prescriptionId);
        if (lockError != null)
            return (false, lockError, null);

        _context.PrescriptionItems.Remove(item);
        await _context.SaveChangesAsync();

        return (true, null, await GetByIdAsync(prescriptionId));
    }
}
