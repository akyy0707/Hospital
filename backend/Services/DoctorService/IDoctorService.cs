using backend.DTOs.Doctors;

namespace backend.Services;

public interface IDoctorService
{
    Task<List<DoctorDto>> GetAllAsync();

    Task<DoctorDto?> GetByIdAsync(int id);

    Task<DoctorProfileDto?> GetMyProfileAsync(int userId);

    Task<DoctorProfileDto?> UpdateMyProfileAsync(
        int userId,
        UpdateDoctorProfileDto dto);

    Task<DoctorDto> CreateAsync(CreateDoctorDto dto);

    Task<DoctorDto?> UpdateAsync(
        int id,
        UpdateDoctorDto dto);

    Task<bool> DeleteAsync(int id);
}