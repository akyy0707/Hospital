using backend.Data;
using backend.Models;
using Microsoft.EntityFrameworkCore;

namespace backend.Services;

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

    // CREATE
    public async Task<LabResult> CreateAsync(LabResult result)
    {
        // Kiểm tra MedicalRecord tồn tại
        var medicalRecord = await _context.MedicalRecords
            .FirstOrDefaultAsync(x =>
                x.MedicalRecordId == result.MedicalRecordId);

        if (medicalRecord == null)
        {
            throw new Exception(
                $"MedicalRecordId {result.MedicalRecordId} không tồn tại.");
        }

        // Kiểm tra Patient tồn tại
        var patient = await _context.Patients
            .FirstOrDefaultAsync(x =>
                x.PatientId == result.PatientId);

        if (patient == null)
        {
            throw new Exception(
                $"PatientId {result.PatientId} không tồn tại.");
        }

        // Kiểm tra MedicalRecord có đúng bệnh nhân không
        if (medicalRecord.PatientId != result.PatientId)
        {
            throw new Exception(
                "MedicalRecordId không thuộc PatientId đã chọn.");
        }

        _context.LabResults.Add(result);

        await _context.SaveChangesAsync();

        return result;
    }

    // UPDATE
    public async Task<bool> UpdateAsync(int id, LabResult data)
    {
        var result = await _context.LabResults
            .FirstOrDefaultAsync(x => x.LabResultId == id);

        if (result == null)
            return false;

        // Kiểm tra MedicalRecord
        var medicalRecord = await _context.MedicalRecords
            .FirstOrDefaultAsync(x =>
                x.MedicalRecordId == data.MedicalRecordId);

        if (medicalRecord == null)
        {
            throw new Exception(
                $"MedicalRecordId {data.MedicalRecordId} không tồn tại.");
        }

        // Kiểm tra Patient
        var patient = await _context.Patients
            .FirstOrDefaultAsync(x =>
                x.PatientId == data.PatientId);

        if (patient == null)
        {
            throw new Exception(
                $"PatientId {data.PatientId} không tồn tại.");
        }

        // Kiểm tra MedicalRecord thuộc Patient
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