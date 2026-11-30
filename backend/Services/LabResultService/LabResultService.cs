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

    // GET ALL
    public async Task<List<LabResult>> GetAllAsync()
    {
        return await _context.LabResults
            .AsNoTracking()
            .OrderByDescending(x => x.ResultDate)
            .ToListAsync();
    }

    // GET BY PATIENT
    public async Task<List<LabResult>> GetByPatientIdAsync(int patientId)
    {
        return await _context.LabResults
            .AsNoTracking()
            .Where(x => x.PatientId == patientId)
            .OrderByDescending(x => x.ResultDate)
            .ToListAsync();
    }

    // GET BY ID
    public async Task<LabResult?> GetByIdAsync(int id)
    {
        return await _context.LabResults
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.LabResultId == id);
    }

    // CREATE - DTO
    public async Task<LabResultDto> CreateAsync(
        CreateLabResultDto dto)
    {
        // Kiểm tra MedicalRecord
        var medicalRecord = await _context.MedicalRecords
            .FirstOrDefaultAsync(x =>
                x.MedicalRecordId == dto.MedicalRecordId);

        if (medicalRecord == null)
        {
            throw new Exception(
                $"MedicalRecordId {dto.MedicalRecordId} không tồn tại.");
        }

        // Kiểm tra Patient
        var patient = await _context.Patients
            .FirstOrDefaultAsync(x =>
                x.PatientId == dto.PatientId);

        if (patient == null)
        {
            throw new Exception(
                $"PatientId {dto.PatientId} không tồn tại.");
        }

        // Kiểm tra MedicalRecord thuộc Patient
        if (medicalRecord.PatientId != dto.PatientId)
        {
            throw new Exception(
                "MedicalRecordId không thuộc PatientId đã chọn.");
        }

        // DTO -> Entity
        var labResult = new LabResult
        {
            MedicalRecordId = dto.MedicalRecordId,
            PatientId = dto.PatientId,
            TestName = dto.TestName,
            Result = dto.Result,
            Unit = dto.Unit,
            ReferenceRange = dto.ReferenceRange,
            Conclusion = dto.Conclusion,
            ResultDate = dto.ResultDate,
            FileUrl = dto.FileUrl
        };

        _context.LabResults.Add(labResult);

        await _context.SaveChangesAsync();

        // Entity -> DTO
        return new LabResultDto
        {
            LabResultId = labResult.LabResultId,
            MedicalRecordId = labResult.MedicalRecordId,
            PatientId = labResult.PatientId,
            TestName = labResult.TestName,
            Result = labResult.Result,
            Unit = labResult.Unit,
            ReferenceRange = labResult.ReferenceRange,
            Conclusion = labResult.Conclusion,
            ResultDate = labResult.ResultDate,
            FileUrl = labResult.FileUrl
        };
    }

    // UPDATE
    public async Task<bool> UpdateAsync(int id, LabResult data)
    {
        var result = await _context.LabResults
            .FirstOrDefaultAsync(x => x.LabResultId == id);

        if (result == null)
            return false;

        if (data.MedicalRecordId == null)
            throw new ArgumentException("MedicalRecordId là bắt buộc cho kết quả không gắn order.");

        var medicalRecord = await _context.MedicalRecords
            .FirstOrDefaultAsync(x =>
                x.MedicalRecordId == data.MedicalRecordId.Value);

        if (medicalRecord == null)
        {
            throw new Exception(
                $"MedicalRecordId {data.MedicalRecordId} không tồn tại.");
        }

        var patient = await _context.Patients
            .FirstOrDefaultAsync(x =>
                x.PatientId == data.PatientId);

        if (patient == null)
        {
            throw new Exception(
                $"PatientId {data.PatientId} không tồn tại.");
        }

        if (medicalRecord.PatientId != data.PatientId)
        {
            throw new Exception(
                "MedicalRecordId không thuộc PatientId đã chọn.");
        }

        result.MedicalRecordId = data.MedicalRecordId;
        result.PatientId = data.PatientId;
        result.TestName = data.TestName;
        result.Result = data.Result;
        result.Unit = data.Unit;
        result.ReferenceRange = data.ReferenceRange;
        result.Conclusion = data.Conclusion;
        result.ResultDate = data.ResultDate;
        result.FileUrl = data.FileUrl;

        await _context.SaveChangesAsync();

        return true;
    }

    // DELETE
    public async Task<bool> DeleteAsync(int id)
    {
        var result = await _context.LabResults
            .FirstOrDefaultAsync(x => x.LabResultId == id);

        if (result == null)
            return false;

        _context.LabResults.Remove(result);

        await _context.SaveChangesAsync();

        return true;
    }
}