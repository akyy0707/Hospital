using backend.Data;
using backend.DTOs.Patient;
using backend.Services.Billing;
using Microsoft.EntityFrameworkCore;

namespace backend.Services.PatientService;

/// <summary>
/// Tổng hợp dữ liệu từng lượt khám (bệnh án, cận lâm sàng, đơn thuốc, hóa đơn) cho bệnh nhân đang đăng nhập.
/// </summary>
public class PatientEncounterService
{
    private readonly HospitalDbContext _context;
    private readonly BillingService _billing;

    public PatientEncounterService(HospitalDbContext context, BillingService billing)
    {
        _context = context;
        _billing = billing;
    }

    public async Task<List<PatientEncounterSummaryDto>> GetMyEncountersAsync(int userId)
    {
        var patientId = await GetPatientIdAsync(userId);
        if (patientId == null)
        {
            return new List<PatientEncounterSummaryDto>();
        }

        var encounters = await _context.Encounters
            .AsNoTracking()
            .Where(x => x.PatientId == patientId && x.CheckedInAt != null)
            .Include(x => x.Appointment)
            .Include(x => x.Doctor).ThenInclude(x => x.User)
            .Include(x => x.Department)
            .OrderByDescending(x => x.CheckedInAt)
            .ToListAsync();

        var encounterIds = encounters.Select(x => x.EncounterId).ToList();
        var appointmentIds = encounters.Select(x => x.AppointmentId).ToList();

        var primaryDiagnoses = await _context.Diagnoses
            .AsNoTracking()
            .Where(d => d.IsPrimary && appointmentIds.Contains(d.MedicalRecord.AppointmentId))
            .Select(d => new { d.MedicalRecord.AppointmentId, d.DiagnosisName })
            .ToListAsync();

        var invoiceStatuses = await _context.Invoices
            .AsNoTracking()
            .Where(i => encounterIds.Contains(i.EncounterId))
            .Select(i => new { i.EncounterId, i.Status })
            .ToListAsync();

        return encounters.Select(x => new PatientEncounterSummaryDto
        {
            EncounterId = x.EncounterId,
            AppointmentCode = x.Appointment.AppointmentCode,
            AppointmentDate = x.Appointment.AppointmentDate,
            DoctorName = x.Doctor.User.FullName,
            DepartmentName = x.Department.DepartmentName,
            Status = x.Status,
            PrimaryDiagnosis = primaryDiagnoses
                .FirstOrDefault(d => d.AppointmentId == x.AppointmentId)?.DiagnosisName,
            InvoiceStatus = invoiceStatuses
                .FirstOrDefault(i => i.EncounterId == x.EncounterId)?.Status
        }).ToList();
    }

    public async Task<PatientEncounterDetailDto?> GetMyEncounterAsync(int userId, int encounterId)
    {
        var patientId = await GetPatientIdAsync(userId);
        if (patientId == null)
        {
            return null;
        }

        var encounter = await _context.Encounters
            .AsNoTracking()
            .Include(x => x.Appointment)
            .Include(x => x.Doctor).ThenInclude(x => x.User)
            .Include(x => x.Department)
            .Include(x => x.Referrals).ThenInclude(x => x.FromDepartment)
            .Include(x => x.Referrals).ThenInclude(x => x.ToDepartment)
            .Include(x => x.Referrals).ThenInclude(x => x.ToDoctor).ThenInclude(x => x.User)
            .FirstOrDefaultAsync(x => x.EncounterId == encounterId && x.PatientId == patientId);
        if (encounter == null)
        {
            return null;
        }

        var record = await _context.MedicalRecords
            .AsNoTracking()
            .Include(x => x.Diagnoses)
            .FirstOrDefaultAsync(x => x.AppointmentId == encounter.AppointmentId);

        var serviceItems = await _context.ServiceOrderItems
            .AsNoTracking()
            .Where(x => x.ServiceOrder.EncounterId == encounterId)
            .Include(x => x.LabResult)
            .Include(x => x.ImagingResult)
            .OrderBy(x => x.OrderedAt)
            .ToListAsync();

        var prescriptions = await _context.Prescriptions
            .AsNoTracking()
            .Where(x => x.EncounterId == encounterId ||
                        (record != null && x.MedicalRecordId == record.MedicalRecordId))
            .Include(x => x.PrescriptionItems).ThenInclude(x => x.Medicine)
            .Include(x => x.Dispensations).ThenInclude(x => x.Items)
            .OrderBy(x => x.PrescriptionDate)
            .ToListAsync();

        var invoice = await _billing.GetInvoiceByEncounterAsync(encounterId);

        return new PatientEncounterDetailDto
        {
            EncounterId = encounter.EncounterId,
            AppointmentCode = encounter.Appointment.AppointmentCode,
            AppointmentDate = encounter.Appointment.AppointmentDate,
            Reason = encounter.Appointment.Reason,
            DoctorName = encounter.Doctor.User.FullName,
            DepartmentName = encounter.Department.DepartmentName,
            Status = encounter.Status,
            CheckedInAt = encounter.CheckedInAt,
            ClosedAt = encounter.ClosedAt,
            Referrals = encounter.Referrals
                .OrderBy(r => r.CreatedAt)
                .Select(r => new PatientEncounterReferralDto
                {
                    FromDepartment = r.FromDepartment.DepartmentName,
                    ToDepartment = r.ToDepartment.DepartmentName,
                    ToDoctor = r.ToDoctor.User.FullName,
                    Reason = r.Reason,
                    CreatedAt = r.CreatedAt
                }).ToList(),
            MedicalRecord = record == null
                ? null
                : new PatientEncounterRecordDto
                {
                    MedicalRecordId = record.MedicalRecordId,
                    Status = record.Status,
                    SignedAt = record.SignedAt,
                    Symptoms = record.Symptoms,
                    Examination = record.Examination,
                    Conclusion = record.Conclusion,
                    Treatment = record.Treatment,
                    Note = record.Note,
                    Diagnoses = record.Diagnoses
                        .OrderByDescending(d => d.IsPrimary)
                        .Select(d => new PatientEncounterDiagnosisDto
                        {
                            Code = d.DiagnosisCode,
                            Name = d.DiagnosisName,
                            Description = d.Description,
                            IsPrimary = d.IsPrimary
                        }).ToList()
                },
            ServiceItems = serviceItems.Select(x => new PatientEncounterServiceItemDto
            {
                ServiceOrderItemId = x.ServiceOrderItemId,
                Type = x.Type,
                Name = x.Name,
                Status = x.Status,
                OrderedAt = x.OrderedAt,
                CompletedAt = x.CompletedAt,
                Result = x.LabResult?.Result,
                Unit = x.LabResult?.Unit,
                ReferenceRange = x.LabResult?.ReferenceRange,
                Description = x.ImagingResult?.Description,
                Conclusion = x.LabResult?.Conclusion ?? x.ImagingResult?.Conclusion,
                ResultDate = x.LabResult?.ResultDate ?? x.ImagingResult?.ResultDate,
                FileUrl = x.LabResult?.FileUrl ?? x.ImagingResult?.FileUrl
            }).ToList(),
            Prescriptions = prescriptions.Select(p =>
            {
                var dispensedByItem = p.Dispensations
                    .Where(d => d.Status == "Completed")
                    .SelectMany(d => d.Items)
                    .GroupBy(i => i.PrescriptionItemId)
                    .ToDictionary(g => g.Key, g => g.Sum(i => i.QuantityDispensed));

                var items = p.PrescriptionItems.Select(i => new PatientEncounterMedicineDto
                {
                    MedicineName = i.Medicine.MedicineName,
                    Unit = i.Medicine.Unit,
                    Quantity = i.Quantity,
                    QuantityDispensed = dispensedByItem.GetValueOrDefault(i.PrescriptionItemId),
                    Dosage = i.Dosage,
                    Frequency = i.Frequency,
                    Duration = i.Duration,
                    Instruction = i.Instruction
                }).ToList();

                var status = items.Count > 0 && items.All(i => i.QuantityDispensed >= i.Quantity)
                    ? "Dispensed"
                    : items.Any(i => i.QuantityDispensed > 0)
                        ? "PartiallyDispensed"
                        : "NotDispensed";

                return new PatientEncounterPrescriptionDto
                {
                    PrescriptionId = p.PrescriptionId,
                    PrescriptionCode = p.PrescriptionCode,
                    PrescriptionDate = p.PrescriptionDate,
                    Note = p.Note,
                    DispensationStatus = status,
                    Items = items
                };
            }).ToList(),
            Invoice = invoice
        };
    }

    private Task<int?> GetPatientIdAsync(int userId) =>
        _context.Patients
            .AsNoTracking()
            .Where(x => x.UserId == userId)
            .Select(x => (int?)x.PatientId)
            .FirstOrDefaultAsync();
}