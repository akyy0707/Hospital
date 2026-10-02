using backend.DTOs.DoctorSchedules;

namespace backend.Services;

public interface IDoctorScheduleService
{
    Task<List<DoctorScheduleDto>> GetAllAsync();

    Task<List<DoctorScheduleDto>> GetPendingAsync();

    Task<DoctorScheduleDto?> GetByIdAsync(int id);

    Task<List<DoctorScheduleDto>> GetByDoctorIdAsync(
        int doctorId);

    Task<List<DoctorScheduleDto>> GetMySchedulesAsync(int userId);

    Task<DoctorScheduleDto?> CreateMyScheduleAsync(
        int userId,
        CreateDoctorScheduleDto dto);

    Task<bool> CancelMyScheduleAsync(int userId, int scheduleId);

    Task<DoctorScheduleDto?> ApproveAsync(int scheduleId);

    Task<DoctorScheduleDto?> RejectAsync(int scheduleId, string reason);

    Task<DoctorScheduleDto?> CancelAsync(int scheduleId);

    Task<DoctorScheduleDto> CreateAsync(
        CreateDoctorScheduleDto dto);

    Task<DoctorScheduleDto?> UpdateAsync(
        int id,
        UpdateDoctorScheduleDto dto);

    Task<bool> DeleteAsync(int id);
}