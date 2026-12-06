using backend.DTOs.Services;

namespace backend.Services.ServiceService;

public interface IServiceService
{
    Task<List<ServiceDto>> GetAllAsync();

    Task<List<ServiceDto>> GetAllForManagementAsync();

    Task<List<ServiceDto>> GetByDepartmentAsync(
        int departmentId);

    Task<ServiceDto?> GetByIdAsync(int id);

    Task<ServiceDto> CreateAsync(CreateServiceDto dto);

    Task<ServiceDto?> UpdateAsync(int id, UpdateServiceDto dto);

    Task<bool> DeleteAsync(int id);
}