using System.Security.Claims;
using backend.Authorization;
using backend.Data;
using Microsoft.EntityFrameworkCore;

namespace backend.Services;

/// <summary>
/// Danh tính người gọi API trong ngữ cảnh lâm sàng.
/// </summary>
public sealed record ClinicalActor(int UserId, bool IsAdmin, int? DoctorId, int? PatientId, bool IsPharmacist)
{
    public bool IsDoctor => DoctorId != null;
}

/// <summary>
/// Kiểm tra quyền truy cập dữ liệu lâm sàng (bệnh án, chẩn đoán, đơn thuốc)
/// dựa trên role và quyền sở hữu dữ liệu.
/// </summary>
public class ClinicalAccessService
{
    private readonly HospitalDbContext _context;

    public ClinicalAccessService(HospitalDbContext context)
    {
        _context = context;
    }

    public async Task<ClinicalActor?> GetActorAsync(ClaimsPrincipal user)
    {
        var claim = user.FindFirst(ClaimTypes.NameIdentifier);
        if (claim == null || !int.TryParse(claim.Value, out var userId))
            return null;

        var doctorId = user.HasPermission(Permissions.DoctorWorkspace)
            ? await _context.Doctors
                .Where(d => d.UserId == userId && d.IsActive)
                .Select(d => (int?)d.DoctorId)
                .FirstOrDefaultAsync()
            : null;

        var patientId = user.HasPermission(Permissions.PatientPortal)
            ? await _context.Patients
                .Where(p => p.UserId == userId)
                .Select(p => (int?)p.PatientId)
                .FirstOrDefaultAsync()
            : null;

        return new ClinicalActor(
            userId,
            user.HasPermission(Permissions.ClinicalReadAll),
            doctorId,
            patientId,
            user.HasPermission(Permissions.PharmacyDispense));
    }

    /// <summary>Đọc dữ liệu của một bệnh nhân: admin, chính bệnh nhân, hoặc bác sĩ từng có lịch với bệnh nhân.</summary>
    public async Task<bool> CanReadPatientAsync(ClinicalActor actor, int patientId)
    {
        if (actor.IsAdmin) return true;
        if (actor.PatientId == patientId) return true;
        if (actor.DoctorId != null)
        {
            return await _context.Appointments.AnyAsync(a =>
                a.PatientId == patientId &&
                a.DoctorId == actor.DoctorId &&
                a.Status != "Cancelled");
        }

        return false;
    }

    /// <summary>Ghi vào bệnh án: chỉ bác sĩ phụ trách bệnh án đó.</summary>
    public async Task<bool> CanWriteRecordAsync(ClinicalActor actor, int medicalRecordId)
    {
        if (actor.DoctorId == null) return false;
        return await _context.MedicalRecords.AnyAsync(m =>
            m.MedicalRecordId == medicalRecordId &&
            m.DoctorId == actor.DoctorId);
    }

    public async Task<bool> CanReadRecordAsync(ClinicalActor actor, int medicalRecordId)
    {
        var record = await _context.MedicalRecords
            .AsNoTracking()
            .Where(m => m.MedicalRecordId == medicalRecordId)
            .Select(m => new { m.PatientId, m.DoctorId })
            .FirstOrDefaultAsync();
        if (record == null) return false;
        if (actor.IsAdmin) return true;
        if (actor.DoctorId == record.DoctorId) return true;
        return actor.PatientId == record.PatientId;
    }

    public async Task<bool> CanWriteAppointmentRecordAsync(ClinicalActor actor, int appointmentId)
    {
        if (actor.DoctorId == null) return false;
        return await _context.Appointments.AnyAsync(a =>
            a.AppointmentId == appointmentId && a.DoctorId == actor.DoctorId);
    }

    public async Task<bool> CanWritePrescriptionAsync(ClinicalActor actor, int prescriptionId)
    {
        if (actor.DoctorId == null) return false;
        return await _context.Prescriptions.AnyAsync(p =>
            p.PrescriptionId == prescriptionId && p.DoctorId == actor.DoctorId);
    }

    public async Task<bool> CanReadPrescriptionAsync(ClinicalActor actor, int prescriptionId)
    {
        var rx = await _context.Prescriptions
            .AsNoTracking()
            .Where(p => p.PrescriptionId == prescriptionId)
            .Select(p => new { p.PatientId, p.DoctorId })
            .FirstOrDefaultAsync();
        if (rx == null) return false;
        if (actor.IsAdmin || actor.IsPharmacist) return true;
        if (actor.DoctorId == rx.DoctorId) return true;
        return actor.PatientId == rx.PatientId;
    }

    public async Task<bool> CanReadDiagnosisAsync(ClinicalActor actor, int diagnosisId)
    {
        var recordId = await _context.Diagnoses
            .Where(d => d.DiagnosisId == diagnosisId)
            .Select(d => (int?)d.MedicalRecordId)
            .FirstOrDefaultAsync();
        return recordId != null && await CanReadRecordAsync(actor, recordId.Value);
    }

    public async Task<bool> CanWriteDiagnosisAsync(ClinicalActor actor, int diagnosisId)
    {
        var recordId = await _context.Diagnoses
            .Where(d => d.DiagnosisId == diagnosisId)
            .Select(d => (int?)d.MedicalRecordId)
            .FirstOrDefaultAsync();
        return recordId != null && await CanWriteRecordAsync(actor, recordId.Value);
    }
}
