using backend.Data;
using backend.Dtos;
using backend.Models;
using Microsoft.EntityFrameworkCore;

namespace backend.Services;

public class DiagnosisService
{
    private readonly HospitalDbContext _context;

    public DiagnosisService(HospitalDbContext context)
    {
        _context = context;
    }

    private static DiagnosisDto ToDto(Diagnosis d) => new()
    {
        DiagnosisId = d.DiagnosisId,
        MedicalRecordId = d.MedicalRecordId,
        DiagnosisCode = d.DiagnosisCode,
        DiagnosisName = d.DiagnosisName,
        Description = d.Description,
        IsPrimary = d.IsPrimary
    };

    // Tạo chẩn đoán cho 1 bệnh án
    public async Task<(bool Success, string? Error, DiagnosisDto? Data)> CreateAsync(CreateDiagnosisDto dto)
    {
        var recordExists = await _context.MedicalRecords.AnyAsync(m => m.MedicalRecordId == dto.MedicalRecordId);
        if (!recordExists)
            return (false, "Không tìm thấy bệnh án.", null);

        var validationError = Validate(dto.DiagnosisCode, dto.DiagnosisName);
        if (validationError != null)
            return (false, validationError, null);

        // Mỗi bệnh án chỉ có 1 chẩn đoán chính (IsPrimary)
        if (dto.IsPrimary)
        {
            var existingPrimary = await _context.Diagnoses
                .Where(d => d.MedicalRecordId == dto.MedicalRecordId && d.IsPrimary)
                .ToListAsync();

            foreach (var p in existingPrimary)
                p.IsPrimary = false;
        }

        var diagnosis = new Diagnosis
        {
            MedicalRecordId = dto.MedicalRecordId,
            DiagnosisCode = NormalizeCode(dto.DiagnosisCode),
            DiagnosisName = dto.DiagnosisName.Trim(),
            Description = dto.Description,
            IsPrimary = dto.IsPrimary
        };

        _context.Diagnoses.Add(diagnosis);
        await _context.SaveChangesAsync();

        return (true, null, ToDto(diagnosis));
    }

    // Cập nhật chẩn đoán
    public async Task<(bool Success, string? Error, DiagnosisDto? Data)> UpdateAsync(int id, UpdateDiagnosisDto dto)
    {
        var diagnosis = await _context.Diagnoses.FirstOrDefaultAsync(d => d.DiagnosisId == id);
        if (diagnosis == null)
            return (false, "Không tìm thấy chẩn đoán.", null);

        var validationError = Validate(dto.DiagnosisCode, dto.DiagnosisName);
        if (validationError != null)
            return (false, validationError, null);

        if (dto.IsPrimary && !diagnosis.IsPrimary)
        {
            var existingPrimary = await _context.Diagnoses
                .Where(d => d.MedicalRecordId == diagnosis.MedicalRecordId && d.IsPrimary && d.DiagnosisId != id)
                .ToListAsync();

            foreach (var p in existingPrimary)
                p.IsPrimary = false;
        }

        diagnosis.DiagnosisCode = NormalizeCode(dto.DiagnosisCode);
        diagnosis.DiagnosisName = dto.DiagnosisName.Trim();
        diagnosis.Description = dto.Description;
        diagnosis.IsPrimary = dto.IsPrimary;

        await _context.SaveChangesAsync();

        return (true, null, ToDto(diagnosis));
    }

    // Xem 1 chẩn đoán
    public async Task<DiagnosisDto?> GetByIdAsync(int id)
    {
        var diagnosis = await _context.Diagnoses.FirstOrDefaultAsync(d => d.DiagnosisId == id);
        return diagnosis == null ? null : ToDto(diagnosis);
    }

    // Xem toàn bộ chẩn đoán của 1 bệnh án
    public async Task<List<DiagnosisDto>> GetByMedicalRecordAsync(int medicalRecordId)
    {
        return await _context.Diagnoses
            .Where(d => d.MedicalRecordId == medicalRecordId)
            .OrderByDescending(d => d.IsPrimary)
            .Select(d => new DiagnosisDto
            {
                DiagnosisId = d.DiagnosisId,
                MedicalRecordId = d.MedicalRecordId,
                DiagnosisCode = d.DiagnosisCode,
                DiagnosisName = d.DiagnosisName,
                Description = d.Description,
                IsPrimary = d.IsPrimary
            })
            .ToListAsync();
    }

    // Xóa chẩn đoán (nếu cần điều chỉnh sai sót)
    public async Task<bool> DeleteAsync(int id)
    {
        var diagnosis = await _context.Diagnoses.FirstOrDefaultAsync(d => d.DiagnosisId == id);
        if (diagnosis == null) return false;

        _context.Diagnoses.Remove(diagnosis);
        await _context.SaveChangesAsync();
        return true;
    }

    private static string? Validate(string? code, string name)
    {
        if (string.IsNullOrWhiteSpace(name))
            return "Tên chẩn đoán không được để trống.";
        if (name.Trim().Length > 255)
            return "Tên chẩn đoán không được vượt quá 255 ký tự.";
        if (!string.IsNullOrWhiteSpace(code) && code.Trim().Length > 20)
            return "Mã chẩn đoán không được vượt quá 20 ký tự.";

        return null;
    }

    private static string? NormalizeCode(string? code) =>
        string.IsNullOrWhiteSpace(code) ? null : code.Trim();
}
