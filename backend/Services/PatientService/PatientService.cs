using backend.Data;
using backend.DTOs.Patient;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Http;

namespace backend.Services.PatientService;

public class PatientService : IPatientService
{
    private readonly HospitalDbContext _context;
    private readonly IWebHostEnvironment _environment;

    public PatientService(HospitalDbContext context, IWebHostEnvironment environment)
    {

        _context = context;
        _environment = environment;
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
    // Update My Avatar
    // =========================================================

    public async Task<PatientProfileDto?> UpdateMyAvatarAsync( int userId, IFormFile file){
        // ==========================================
        // 1. Kiểm tra file
        // ==========================================

        if (file == null || file.Length == 0)
            throw new Exception("Vui lòng chọn ảnh.");

        // 5 MB
        const long maxFileSize = 5 * 1024 * 1024;

        if (file.Length > maxFileSize)
            throw new Exception(
                "Ảnh không được vượt quá 5MB."
            );

        // ==========================================
        // 2. Kiểm tra extension
        // ==========================================

        var allowedExtensions = new[]
        {
        ".jpg",
        ".jpeg",
        ".png",
        ".webp"
    };

        var extension =
            Path.GetExtension(file.FileName)
                .ToLowerInvariant();

        if (!allowedExtensions.Contains(extension))
        {
            throw new Exception(
                "Chỉ hỗ trợ ảnh JPG, JPEG, PNG hoặc WEBP."
            );
        }

        // ==========================================
        // 3. Tìm Patient
        // ==========================================

        var patient = await _context.Patients
            .Include(x => x.User)
            .FirstOrDefaultAsync(x => x.UserId == userId);

        if (patient == null)
            return null;

        // ==========================================
        // 4. Tạo thư mục upload
        // ==========================================

        var uploadFolder = Path.Combine(
            _environment.WebRootPath ?? "wwwroot",
            "uploads",
            "avatars"
        );

        if (!Directory.Exists(uploadFolder))
        {
            Directory.CreateDirectory(uploadFolder);
        }

        // ==========================================
        // 5. Xóa avatar cũ nếu là file local
        // ==========================================

        if (!string.IsNullOrWhiteSpace(
                patient.User.AvatarUrl))
        {
            var oldAvatarUrl =
                patient.User.AvatarUrl;

            if (oldAvatarUrl.StartsWith(
                    "/uploads/avatars/",
                    StringComparison.OrdinalIgnoreCase))
            {
                var oldFileName =
                    Path.GetFileName(oldAvatarUrl);

                var oldFilePath =
                    Path.Combine(
                        uploadFolder,
                        oldFileName
                    );

                if (File.Exists(oldFilePath))
                {
                    try
                    {
                        File.Delete(oldFilePath);
                    }
                    catch
                    {
                        // Không làm fail request
                        // nếu không xóa được file cũ
                    }
                }
            }
        }

        // ==========================================
        // 6. Tạo tên file mới
        // ==========================================

        var fileName =
            $"{Guid.NewGuid():N}{extension}";

        var filePath =
            Path.Combine(
                uploadFolder,
                fileName
            );

        // ==========================================
        // 7. Lưu file
        // ==========================================

        await using (var stream =
            new FileStream(
                filePath,
                FileMode.Create))
        {
            await file.CopyToAsync(stream);
        }

        // ==========================================
        // 8. Lưu URL vào User
        // ==========================================

        patient.User.AvatarUrl =
            $"/uploads/avatars/{fileName}";

        patient.User.UpdatedAt =
            DateTime.Now;

        await _context.SaveChangesAsync();

        // ==========================================
        // 9. Trả về profile mới
        // ==========================================

        return await GetMyProfileAsync(userId);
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