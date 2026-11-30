using backend.Data;
using backend.Models;
using Microsoft.EntityFrameworkCore;

namespace backend.Services.ImagingResultService;

public class ImagingResultService
{
    private readonly HospitalDbContext _context;

    public ImagingResultService(HospitalDbContext context)
    {
        _context = context;
    }

    public async Task<List<ImagingResult>> GetAllAsync()
    {
        return await _context.ImagingResults
            .AsNoTracking()
            .OrderByDescending(x => x.ResultDate)
            .ToListAsync();
    }

    public async Task<List<ImagingResult>> GetByPatientIdAsync(int patientId)
    {
        return await _context.ImagingResults
            .AsNoTracking()
            .Where(x => x.PatientId == patientId)
            .OrderByDescending(x => x.ResultDate)
            .ToListAsync();
    }

    public async Task<ImagingResult?> GetByIdAsync(int id)
    {
        return await _context.ImagingResults
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.ImagingResultId == id);
    }

    public async Task<ImagingResult> CreateAsync(ImagingResult result)
    {
        await ValidateReferencesAsync(result.MedicalRecordId, result.PatientId);
        result.ServiceOrderItemId = null;
        result.ServiceOrderItem = null;

        _context.ImagingResults.Add(result);
        await _context.SaveChangesAsync();

        return result;
    }

    public async Task<bool> UpdateAsync(int id, ImagingResult data)
    {
        var result = await _context.ImagingResults
            .FirstOrDefaultAsync(x => x.ImagingResultId == id);

        if (result == null)
            return false;

        await ValidateReferencesAsync(data.MedicalRecordId, data.PatientId);

        result.MedicalRecordId = data.MedicalRecordId;
        result.PatientId = data.PatientId;
        result.ImagingType = data.ImagingType;
        result.Description = data.Description;
        result.Conclusion = data.Conclusion;
        result.ResultDate = data.ResultDate;
        result.FileUrl = data.FileUrl;

        await _context.SaveChangesAsync();

        return true;
    }

    private async Task ValidateReferencesAsync(int? medicalRecordId, int patientId)
    {
        if (medicalRecordId == null)
        {
            throw new ArgumentException("MedicalRecordId là bắt buộc cho kết quả không gắn order.");
        }

        var medicalRecord = await _context.MedicalRecords
            .FirstOrDefaultAsync(x => x.MedicalRecordId == medicalRecordId.Value);

        if (medicalRecord == null)
        {
            throw new Exception(
                $"MedicalRecordId {medicalRecordId} không tồn tại.");
        }

        var patientExists = await _context.Patients
            .AnyAsync(x => x.PatientId == patientId);

        if (!patientExists)
        {
            throw new Exception(
                $"PatientId {patientId} không tồn tại.");
        }

        if (medicalRecord.PatientId != patientId)
        {
            throw new Exception(
                "MedicalRecordId không thuộc PatientId đã chọn.");
        }
    }

    public async Task<bool> DeleteAsync(int id)
    {
        var result = await _context.ImagingResults
            .FirstOrDefaultAsync(x => x.ImagingResultId == id);

        if (result == null)
            return false;

        _context.ImagingResults.Remove(result);
        await _context.SaveChangesAsync();

        return true;
    }
}