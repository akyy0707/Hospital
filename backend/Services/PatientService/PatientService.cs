using backend.Data;
using backend.DTOs.Patient;
using Microsoft.EntityFrameworkCore;

namespace backend.Services.PatientService;

public class PatientService : IPatientService
{
    private readonly HospitalDbContext _context;

    public PatientService(HospitalDbContext context)
    {
        _context = context;
    }

    // =========================================================
    // GET MY PROFILE
    // =========================================================
    public async Task<PatientProfileDto?> GetMyProfileAsync(int userId)
    {
        var patient = await _context.Patients
            .Include(p => p.User)
            .AsNoTracking()
            .FirstOrDefaultAsync(p => p.UserId == userId);

        if (patient == null)
        {
            return null;
        }

        return MapToPatientProfileDto(patient);
    }

    // =========================================================
    // UPDATE MY PROFILE
    // =========================================================
    public async Task<PatientProfileDto?> UpdateMyProfileAsync(
        int userId,
        UpdatePatientProfileDto dto)
    {
        var patient = await _context.Patients
            .Include(p => p.User)
            .FirstOrDefaultAsync(p => p.UserId == userId);

        if (patient == null)
        {
            return null;
        }

        // =====================================================
        // UPDATE USERS
        // =====================================================

        patient.User.FullName = dto.FullName;
        patient.User.Phone = dto.Phone;
        patient.User.AvatarUrl = dto.AvatarUrl;
        patient.User.Gender = dto.Gender;
        patient.User.DateOfBirth = dto.DateOfBirth;
        patient.User.Address = dto.Address;
        patient.User.UpdatedAt = DateTime.Now;

        // =====================================================
        // UPDATE PATIENTS
        // =====================================================

        patient.CCCD = dto.CCCD;
        patient.EmergencyContact = dto.EmergencyContact;
        patient.EmergencyPhone = dto.EmergencyPhone;
        patient.InsuranceNumber = dto.InsuranceNumber;
        patient.BloodType = dto.BloodType;

        await _context.SaveChangesAsync();

        return MapToPatientProfileDto(patient);
    }

    // =========================================================
    // GET MY MEDICAL HISTORY
    // =========================================================
    public async Task<List<MedicalHistoryDto>> GetMyMedicalHistoryAsync(
        int userId)
    {
        var patient = await _context.Patients
            .AsNoTracking()
            .FirstOrDefaultAsync(p => p.UserId == userId);

        if (patient == null)
        {
            return new List<MedicalHistoryDto>();
        }

        var records = await _context.MedicalRecords
            .Where(x => x.PatientId == patient.PatientId)

            // Doctor
            .Include(x => x.Doctor)
                .ThenInclude(x => x.User)

            // Department
            .Include(x => x.Doctor)
                .ThenInclude(x => x.Department)

            // Appointment
            .Include(x => x.Appointment)

            // Diagnoses
            .Include(x => x.Diagnoses)

            // Prescriptions
            .Include(x => x.Prescriptions)
                .ThenInclude(x => x.PrescriptionItems)
                    .ThenInclude(x => x.Medicine)

            // Laboratory results
            .Include(x => x.LabResults)

            // Imaging results
            .Include(x => x.ImagingResults)

            .AsNoTracking()
            .OrderByDescending(x => x.VisitDate)
            .ToListAsync();

        return records.Select(x => new MedicalHistoryDto
        {
            MedicalRecordId = x.MedicalRecordId,

            VisitDate = x.VisitDate,

            DoctorId = x.DoctorId,
            DoctorName = x.Doctor.User.FullName,

            DepartmentId = x.Doctor.DepartmentId,
            DepartmentName = x.Doctor.Department.DepartmentName,

            AppointmentId = x.AppointmentId,

            Symptoms = x.Symptoms,
            Examination = x.Examination,
            Conclusion = x.Conclusion,
            Treatment = x.Treatment,
            Note = x.Note,

            Diagnoses = x.Diagnoses
                .Select(d => new DiagnosisDto
                {
                    DiagnosisId = d.DiagnosisId,
                    DiagnosisCode = d.DiagnosisCode,
                    DiagnosisName = d.DiagnosisName,
                    Description = d.Description,
                    IsPrimary = d.IsPrimary
                })
                .ToList(),

            Prescriptions = x.Prescriptions
                .Select(p => new PrescriptionDto
                {
                    PrescriptionId = p.PrescriptionId,
                    PrescriptionCode = p.PrescriptionCode,
                    PrescriptionDate = p.PrescriptionDate,
                    Note = p.Note,

                    Items = p.PrescriptionItems
                        .Select(item => new PrescriptionItemDto
                        {
                            PrescriptionItemId =
                                item.PrescriptionItemId,

                            MedicineId = item.MedicineId,

                            MedicineName =
                                item.Medicine.MedicineName,

                            Unit =
                                item.Medicine.Unit,

                            Quantity =
                                item.Quantity,

                            Dosage =
                                item.Dosage,

                            Frequency =
                                item.Frequency,

                            Duration =
                                item.Duration,

                            Instruction =
                                item.Instruction
                        })
                        .ToList()
                })
                .ToList(),

            LabResults = x.LabResults
                .Select(l => new LabResultDto
                {
                    LabResultId = l.LabResultId,
                    TestName = l.TestName,
                    Result = l.Result,
                    Unit = l.Unit,
                    ReferenceRange = l.ReferenceRange,
                    Conclusion = l.Conclusion,
                    ResultDate = l.ResultDate,
                    FileUrl = l.FileUrl
                })
                .ToList(),

            ImagingResults = x.ImagingResults
                .Select(i => new ImagingResultDto
                {
                    ImagingResultId = i.ImagingResultId,
                    ImagingType = i.ImagingType,
                    Description = i.Description,
                    Conclusion = i.Conclusion,
                    ResultDate = i.ResultDate,
                    FileUrl = i.FileUrl
                })
                .ToList()

        }).ToList();
    }

    // =========================================================
    // GET PATIENT BY ID
    // =========================================================
    public async Task<PatientProfileDto?> GetPatientByIdAsync(
        int patientId)
    {
        var patient = await _context.Patients
            .Include(p => p.User)
            .AsNoTracking()
            .FirstOrDefaultAsync(p => p.PatientId == patientId);

        if (patient == null)
        {
            return null;
        }

        return MapToPatientProfileDto(patient);
    }

    // =========================================================
    // MAP PATIENT -> DTO
    // =========================================================
    private static PatientProfileDto MapToPatientProfileDto(
        Models.Patient patient)
    {
        return new PatientProfileDto
        {
            PatientId = patient.PatientId,

            PatientCode = patient.PatientCode,

            Username = patient.User.Username,

            Email = patient.User.Email,

            FullName = patient.User.FullName,

            Phone = patient.User.Phone,

            AvatarUrl = patient.User.AvatarUrl,

            Gender = patient.User.Gender,

            DateOfBirth = patient.User.DateOfBirth,

            Address = patient.User.Address,

            CCCD = patient.CCCD,

            EmergencyContact = patient.EmergencyContact,

            EmergencyPhone = patient.EmergencyPhone,

            InsuranceNumber = patient.InsuranceNumber,

            BloodType = patient.BloodType
        };
    }
}