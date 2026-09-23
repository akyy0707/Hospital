using backend.DTOs.Doctors;

namespace backend.Services;

public interface IDoctorService
{
    Task<List<DoctorDto>> GetAllAsync();

    Task<DoctorDto?> GetByIdAsync(int id);

    Task<DoctorDto> CreateAsync(CreateDoctorDto dto);

    Task<DoctorDto?> UpdateAsync(
        int id,
        UpdateDoctorDto dto);

    Task<bool> DeleteAsync(int id);
}