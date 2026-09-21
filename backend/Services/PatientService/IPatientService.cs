using backend.DTOs.Patient;

namespace backend.Services.PatientService;

public interface IPatientService
{
    // Lấy thông tin bệnh nhân đang đăng nhập
    Task<PatientProfileDto?> GetMyProfileAsync(int userId);

    // Cập nhật thông tin bệnh nhân đang đăng nhập
    Task<PatientProfileDto?> UpdateMyProfileAsync(
        int userId,
        UpdatePatientProfileDto dto);

    // Lấy lịch sử khám của bệnh nhân đang đăng nhập
    Task<List<MedicalHistoryDto>> GetMyMedicalHistoryAsync(int userId);

    // Lấy thông tin bệnh nhân theo PatientId
    Task<PatientProfileDto?> GetPatientByIdAsync(int patientId);
}