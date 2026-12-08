using backend.Data;
using backend.DTOs.LabResults;
using backend.Models;
using Microsoft.EntityFrameworkCore;

namespace backend.Services.LabResultService;

public class LabResultService
{
    private readonly HospitalDbContext _context;

    public LabResultService(HospitalDbContext context)
    {
        _context = context;
    }

    public async Task<List<LabResultDto>> GetAllAsync(int userId, string role)
    {
        return await ApplyAccessScope(_context.LabResults.AsNoTracking(), userId, role)
            .OrderByDescending(x => x.ResultDate)
            .Select(ToDto())
            .ToListAsync();
    }

    public async Task<List<LabResultDto>> GetByPatientIdAsync(
        int patientId,
        int userId,
        string role)
    {
        return await ApplyAccessScope(_context.LabResults.AsNoTracking(), userId, role)
            .Where(x => x.PatientId == patientId)
            .OrderByDescending(x => x.ResultDate)
            .Select(ToDto())
            .ToListAsync();
    }

    public async Task<LabResultDto?> GetByIdAsync(int id, int userId, string role)
    {
        return await ApplyAccessScope(_context.LabResults.AsNoTracking(), userId, role)
            .Where(x => x.LabResultId == id)
            .Select(ToDto())
            .FirstOrDefaultAsync();
    }

    public async Task<LabResultDto?> GetByServiceOrderItemIdAsync(
        int itemId,
        int userId,
        string role)
    {
        return await ApplyAccessScope(_context.LabResults.AsNoTracking(), userId, role)
            .Where(x => x.ServiceOrderItemId == itemId)
            .Select(ToDto())
            .FirstOrDefaultAsync();
    }

    private static IQueryable<LabResult> ApplyAccessScope(
        IQueryable<LabResult> query,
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

    private static System.Linq.Expressions.Expression<Func<LabResult, LabResultDto>> ToDto()
    {
        return x => new LabResultDto
        {
            LabResultId = x.LabResultId,
            MedicalRecordId = x.MedicalRecordId,
            ServiceOrderItemId = x.ServiceOrderItemId,
            EncounterId = x.ServiceOrderItem != null
                ? x.ServiceOrderItem.ServiceOrder.EncounterId
                : x.MedicalRecord != null ? x.MedicalRecord.EncounterId : null,
            PatientId = x.PatientId,
            TestName = x.TestName,
            Result = x.Result,
            Unit = x.Unit,
            ReferenceRange = x.ReferenceRange,
            Conclusion = x.Conclusion,
            ResultDate = x.ResultDate,
            FileUrl = x.FileUrl
        };
    }
}
