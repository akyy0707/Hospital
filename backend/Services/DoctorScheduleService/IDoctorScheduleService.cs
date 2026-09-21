using backend.DTOs.DoctorSchedules;

namespace backend.Services;

public interface IDoctorScheduleService
{
    Task<List<DoctorScheduleDto>> GetAllAsync();

    Task<DoctorScheduleDto?> GetByIdAsync(int id);

    Task<List<DoctorScheduleDto>> GetByDoctorIdAsync(
        int doctorId);

    Task<DoctorScheduleDto> CreateAsync(
        CreateDoctorScheduleDto dto);

    Task<DoctorScheduleDto?> UpdateAsync(
        int id,
        UpdateDoctorScheduleDto dto);

    Task<bool> DeleteAsync(int id);
}