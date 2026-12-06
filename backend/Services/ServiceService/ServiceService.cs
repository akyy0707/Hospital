using backend.Data;
using backend.DTOs.Services;
using backend.Models;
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
        return await Project(_context.Services
            .AsNoTracking()
            .Where(s => s.IsActive)).ToListAsync();
    }

    public async Task<List<ServiceDto>> GetAllForManagementAsync()
    {
        return await Project(_context.Services.AsNoTracking()).ToListAsync();
    }

    public async Task<List<ServiceDto>> GetByDepartmentAsync(
        int departmentId)
    {
        return await Project(_context.Services
            .AsNoTracking()
            .Where(s =>
                s.DepartmentId == departmentId &&
                s.IsActive)).ToListAsync();
    }

    public async Task<ServiceDto?> GetByIdAsync(int id)
    {
        return await Project(_context.Services
            .AsNoTracking()
            .Where(s =>
                s.ServiceId == id &&
                s.IsActive)).FirstOrDefaultAsync();
    }

    public async Task<ServiceDto> CreateAsync(CreateServiceDto dto)
    {
        await ValidateCatalogEntryAsync(dto.DepartmentId, dto.ServiceName);

        var service = new Service
        {
            DepartmentId = dto.DepartmentId,
            ServiceName = dto.ServiceName.Trim(),
            Description = NormalizeDescription(dto.Description),
            Price = dto.Price,
            DurationMinutes = dto.DurationMinutes,
            IsActive = true
        };

        _context.Services.Add(service);
        await _context.SaveChangesAsync();
        return (await GetByIdAsync(service.ServiceId))!;
    }

    public async Task<ServiceDto?> UpdateAsync(int id, UpdateServiceDto dto)
    {
        var service = await _context.Services
            .FirstOrDefaultAsync(s => s.ServiceId == id);
        if (service == null)
            return null;

        await ValidateCatalogEntryAsync(dto.DepartmentId, dto.ServiceName, id);

        service.DepartmentId = dto.DepartmentId;
        service.ServiceName = dto.ServiceName.Trim();
        service.Description = NormalizeDescription(dto.Description);
        service.Price = dto.Price;
        service.DurationMinutes = dto.DurationMinutes;
        service.IsActive = dto.IsActive;

        await _context.SaveChangesAsync();
        return await Project(_context.Services
            .AsNoTracking()
            .Where(s => s.ServiceId == id))
            .FirstOrDefaultAsync();
    }

    public async Task<bool> DeleteAsync(int id)
    {
        var service = await _context.Services
            .FirstOrDefaultAsync(s => s.ServiceId == id);
        if (service == null)
            return false;

        service.IsActive = false;
        await _context.SaveChangesAsync();
        return true;
    }

    private async Task ValidateCatalogEntryAsync(
        int departmentId,
        string serviceName,
        int? excludingServiceId = null)
    {
        if (!await _context.Departments.AnyAsync(d => d.DepartmentId == departmentId))
            throw new InvalidOperationException("Không tìm thấy chuyên khoa.");

        var normalizedName = serviceName.Trim().ToLower();
        var nameExists = await _context.Services.AnyAsync(s =>
            s.DepartmentId == departmentId &&
            s.ServiceId != excludingServiceId &&
            s.ServiceName.ToLower() == normalizedName);
        if (nameExists)
            throw new InvalidOperationException(
                "Tên dịch vụ đã tồn tại trong chuyên khoa này.");
    }

    private static string? NormalizeDescription(string? description)
    {
        var value = description?.Trim();
        return string.IsNullOrEmpty(value) ? null : value;
    }

    private static IQueryable<ServiceDto> Project(IQueryable<Service> services) =>
        services.Select(s => new ServiceDto
        {
            ServiceId = s.ServiceId,
            DepartmentId = s.DepartmentId,
            ServiceName = s.ServiceName,
            Description = s.Description,
            Price = s.Price,
            DurationMinutes = s.DurationMinutes,
            IsActive = s.IsActive,
            DepartmentName = s.Department.DepartmentName
        });
}