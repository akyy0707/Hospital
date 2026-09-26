using backend.Data;
using backend.DTOs.Services;
using Microsoft.EntityFrameworkCore;

namespace backend.Services.ServiceService;

public class ServiceService : IServiceService
{
    private readonly HospitalDbContext _context;

    public ServiceService(HospitalDbContext context)
    {
        _context = context;
    }

    public async Task<List<ServiceDto>> GetAllAsync()
    {
        return await _context.Services
            .AsNoTracking()
            .Where(s => s.IsActive)
            .Select(s => new ServiceDto
            {
                ServiceId = s.ServiceId,
                DepartmentId = s.DepartmentId,
                ServiceName = s.ServiceName,
                Description = s.Description,
                Price = s.Price,
                DurationMinutes = s.DurationMinutes,
                IsActive = s.IsActive,
                DepartmentName =
                    s.Department.DepartmentName
            })
            .ToListAsync();
    }

    public async Task<List<ServiceDto>> GetByDepartmentAsync(
        int departmentId)
    {
        return await _context.Services
            .AsNoTracking()
            .Where(s =>
                s.DepartmentId == departmentId &&
                s.IsActive)
            .Select(s => new ServiceDto
            {
                ServiceId = s.ServiceId,
                DepartmentId = s.DepartmentId,
                ServiceName = s.ServiceName,
                Description = s.Description,
                Price = s.Price,
                DurationMinutes = s.DurationMinutes,
                IsActive = s.IsActive,
                DepartmentName =
                    s.Department.DepartmentName
            })
            .ToListAsync();
    }

    public async Task<ServiceDto?> GetByIdAsync(int id)
    {
        return await _context.Services
            .AsNoTracking()
            .Where(s =>
                s.ServiceId == id &&
                s.IsActive)
            .Select(s => new ServiceDto
            {
                ServiceId = s.ServiceId,
                DepartmentId = s.DepartmentId,
                ServiceName = s.ServiceName,
                Description = s.Description,
                Price = s.Price,
                DurationMinutes = s.DurationMinutes,
                IsActive = s.IsActive,
                DepartmentName =
                    s.Department.DepartmentName
            })
            .FirstOrDefaultAsync();
    }
}