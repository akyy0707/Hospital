using backend.Data;
using backend.DTOs.ImagingResults;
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

    public async Task<List<ImagingResultDto>> GetAllAsync(int userId, string role)
    {
        return await ApplyAccessScope(_context.ImagingResults.AsNoTracking(), userId, role)
            .OrderByDescending(x => x.ResultDate)
            .Select(ToDto())
            .ToListAsync();
    }

    public async Task<List<ImagingResultDto>> GetByPatientIdAsync(
        int patientId,
        int userId,
        string role)
    {
        return await ApplyAccessScope(_context.ImagingResults.AsNoTracking(), userId, role)
            .Where(x => x.PatientId == patientId)
            .OrderByDescending(x => x.ResultDate)
            .Select(ToDto())
            .ToListAsync();
    }

    public async Task<ImagingResultDto?> GetByIdAsync(int id, int userId, string role)
    {
        return await ApplyAccessScope(_context.ImagingResults.AsNoTracking(), userId, role)
            .Where(x => x.ImagingResultId == id)
            .Select(ToDto())
            .FirstOrDefaultAsync();
    }

    public async Task<ImagingResultDto?> GetByServiceOrderItemIdAsync(
        int serviceOrderItemId,
        int userId,
        string role)
    {
        return await ApplyAccessScope(_context.ImagingResults.AsNoTracking(), userId, role)
            .Where(x => x.ServiceOrderItemId == serviceOrderItemId)
            .Select(ToDto())
            .FirstOrDefaultAsync();
    }

    private static IQueryable<ImagingResult> ApplyAccessScope(
        IQueryable<ImagingResult> query,
        int userId,
        string role)
    {
        return role switch
        {
            "ADMIN" => query,
            "DOCTOR" => query.Where(x =>
                (x.MedicalRecord != null && x.MedicalRecord.Doctor.UserId == userId) ||
                (x.ServiceOrderItem != null &&
                 x.ServiceOrderItem.ServiceOrder.Doctor.UserId == userId)),
            "PATIENT" => query.Where(x => x.Patient.UserId == userId),
            _ => query.Where(_ => false)
        };
    }

    private static System.Linq.Expressions.Expression<Func<ImagingResult, ImagingResultDto>> ToDto()
    {
        return x => new ImagingResultDto
        {
            ImagingResultId = x.ImagingResultId,
            MedicalRecordId = x.MedicalRecordId,
            ServiceOrderItemId = x.ServiceOrderItemId,
            EncounterId = x.ServiceOrderItem != null
                ? x.ServiceOrderItem.ServiceOrder.EncounterId
                : x.MedicalRecord != null ? x.MedicalRecord.EncounterId : null,
            PatientId = x.PatientId,
            ImagingType = x.ImagingType,
            Description = x.Description,
            Conclusion = x.Conclusion,
            ResultDate = x.ResultDate,
            FileUrl = x.FileUrl
        };
    }
}
