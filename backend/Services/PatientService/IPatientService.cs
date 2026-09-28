using backend.DTOs.Patient;
using Microsoft.AspNetCore.Http;

namespace backend.Services.PatientService;

public interface IPatientService
{
    Task<PatientProfileDto?> GetMyProfileAsync(int userId);

    Task<PatientProfileDto?> UpdateMyProfileAsync(
        int userId,
        UpdatePatientProfileDto dto);

    Task<List<MedicalHistoryDto>> GetMyMedicalHistoryAsync(
        int userId);

    Task<PatientProfileDto?> GetPatientByIdAsync(
        int patientId);

    Task<PatientProfileDto?> UpdateMyAvatarAsync(
        int userId,
        IFormFile file);
}