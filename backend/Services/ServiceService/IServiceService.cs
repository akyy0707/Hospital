using backend.DTOs.Services;

namespace backend.Services.ServiceService;

public interface IServiceService
{
    Task<List<ServiceDto>> GetAllAsync();

    Task<List<ServiceDto>> GetByDepartmentAsync(
        int departmentId);

    Task<ServiceDto?> GetByIdAsync(int id);
}