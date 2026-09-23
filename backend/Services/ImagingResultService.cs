using backend.Data;
using backend.Models;
using Microsoft.EntityFrameworkCore;

namespace backend.Services;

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