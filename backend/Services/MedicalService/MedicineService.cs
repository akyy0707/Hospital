using backend.Data;
using backend.Dtos;
using backend.Models;
using Microsoft.EntityFrameworkCore;

namespace backend.Services;

public class MedicineService
{
    private readonly HospitalDbContext _context;

    public MedicineService(HospitalDbContext context)
    {
        _context = context;
    }

    private static MedicineDto ToDto(Medicine m) => new()
    {
        MedicineId = m.MedicineId,
        MedicineCode = m.MedicineCode,
        MedicineName = m.MedicineName,
        Unit = m.Unit,
        Description = m.Description,
        Price = m.Price,
        IsActive = m.IsActive
    };

    // Danh sách thuốc + tìm kiếm theo tên/mã (keyword có thể null = lấy tất cả)
    public async Task<List<MedicineDto>> GetAllAsync(string? keyword = null, bool onlyActive = true)
    {
        var query = _context.Medicines.AsQueryable();

        if (onlyActive)
            query = query.Where(m => m.IsActive);

        if (!string.IsNullOrWhiteSpace(keyword))
        {
            var kw = keyword.Trim().ToLower();
            query = query.Where(m =>
                m.MedicineName.ToLower().Contains(kw) ||
                m.MedicineCode.ToLower().Contains(kw));
        }

        return await query
            .OrderBy(m => m.MedicineName)
            .Select(m => new MedicineDto
            {
                MedicineId = m.MedicineId,
                MedicineCode = m.MedicineCode,
                MedicineName = m.MedicineName,
                Unit = m.Unit,
                Description = m.Description,
                Price = m.Price,
                IsActive = m.IsActive
            })
            .ToListAsync();
    }

    public async Task<MedicineDto?> GetByIdAsync(int id)
    {
        var medicine = await _context.Medicines.FirstOrDefaultAsync(m => m.MedicineId == id);
        return medicine == null ? null : ToDto(medicine);
    }

    // Thêm thuốc mới
    public async Task<(bool Success, string? Error, MedicineDto? Data)> CreateAsync(CreateMedicineDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.MedicineCode))
            return (false, "Mã thuốc không được để trống.", null);

        var medicineCode = dto.MedicineCode.Trim();
        if (medicineCode.Length > 30)
            return (false, "Mã thuốc không được vượt quá 30 ký tự.", null);

        var validationError = ValidateDetails(dto.MedicineName, dto.Unit, dto.Price);
        if (validationError != null)
            return (false, validationError, null);

        var codeExists = await _context.Medicines.AnyAsync(m => m.MedicineCode == medicineCode);
        if (codeExists)
            return (false, "Mã thuốc đã tồn tại.", null);

        var medicine = new Medicine
        {
            MedicineCode = medicineCode,
            MedicineName = dto.MedicineName.Trim(),
            Unit = dto.Unit.Trim(),
            Description = string.IsNullOrWhiteSpace(dto.Description) ? null : dto.Description.Trim(),
            Price = dto.Price,
            IsActive = true
        };

        _context.Medicines.Add(medicine);
        await _context.SaveChangesAsync();

        return (true, null, ToDto(medicine));
    }

    // Sửa thông tin thuốc
    public async Task<(bool Success, string? Error, MedicineDto? Data)> UpdateAsync(int id, UpdateMedicineDto dto)
    {
        var medicine = await _context.Medicines.FirstOrDefaultAsync(m => m.MedicineId == id);
        if (medicine == null)
            return (false, "Không tìm thấy thuốc.", null);

        var validationError = ValidateDetails(dto.MedicineName, dto.Unit, dto.Price);
        if (validationError != null)
            return (false, validationError, null);

        medicine.MedicineName = dto.MedicineName.Trim();
        medicine.Unit = dto.Unit.Trim();
        medicine.Description = string.IsNullOrWhiteSpace(dto.Description) ? null : dto.Description.Trim();
        medicine.Price = dto.Price;
        medicine.IsActive = dto.IsActive;

        await _context.SaveChangesAsync();

        return (true, null, ToDto(medicine));
    }

    // Xóa thuốc: nếu đã từng được kê trong đơn thuốc thì không xóa cứng (ràng buộc dữ liệu y tế),
    // chỉ ẩn (IsActive = false) để không dùng để kê đơn tiếp; nếu chưa từng dùng thì xóa hẳn.
    public async Task<(bool Success, string? Error)> DeleteAsync(int id)
    {
        var medicine = await _context.Medicines.FirstOrDefaultAsync(m => m.MedicineId == id);
        if (medicine == null)
            return (false, "Không tìm thấy thuốc.");

        var isUsed = await _context.PrescriptionItems.AnyAsync(pi => pi.MedicineId == id);

        if (isUsed)
        {
            medicine.IsActive = false;
            await _context.SaveChangesAsync();
            return (true, null);
        }

        _context.Medicines.Remove(medicine);
        await _context.SaveChangesAsync();
        return (true, null);
    }

    private static string? ValidateDetails(string name, string unit, decimal? price)
    {
        if (string.IsNullOrWhiteSpace(name))
            return "Tên thuốc không được để trống.";
        if (name.Trim().Length > 200)
            return "Tên thuốc không được vượt quá 200 ký tự.";
        if (string.IsNullOrWhiteSpace(unit))
            return "Đơn vị thuốc không được để trống.";
        if (unit.Trim().Length > 30)
            return "Đơn vị thuốc không được vượt quá 30 ký tự.";
        if (price < 0)
            return "Giá thuốc không được âm.";
        if (price > 9999999999999999.99m)
            return "Giá thuốc vượt quá giới hạn lưu trữ.";

        return null;
    }
}
