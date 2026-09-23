using backend.Data;
using backend.DTOs.Departments;
using backend.Models;
using Microsoft.EntityFrameworkCore;

namespace backend.Services;

public class DepartmentService : IDepartmentService
{
    private readonly HospitalDbContext _context;

    public DepartmentService(HospitalDbContext context)
    {
        _context = context;
    }

    public async Task<List<DepartmentDto>> GetAllAsync()
    {
        return await _context.Departments
            .AsNoTracking()
            .Select(d => new DepartmentDto
            {
                DepartmentId = d.DepartmentId,
                DepartmentName = d.DepartmentName,
                Description = d.Description,
                ImageUrl = d.ImageUrl,
                IsActive = d.IsActive,
                CreatedAt = d.CreatedAt,
                UpdatedAt = d.UpdatedAt,
                DoctorCount = d.Doctors.Count
            })
            .ToListAsync();
    }

    public async Task<DepartmentDto?> GetByIdAsync(int id)
    {
        return await _context.Departments
            .AsNoTracking()
            .Where(d => d.DepartmentId == id)
            .Select(d => new DepartmentDto
            {
                DepartmentId = d.DepartmentId,
                DepartmentName = d.DepartmentName,
                Description = d.Description,
                ImageUrl = d.ImageUrl,
                IsActive = d.IsActive,
                CreatedAt = d.CreatedAt,
                UpdatedAt = d.UpdatedAt,
                DoctorCount = d.Doctors.Count
            })
            .FirstOrDefaultAsync();
    }

    public async Task<DepartmentDto> CreateAsync(
        CreateDepartmentDto dto)
    {
        var nameExists = await _context.Departments
            .AnyAsync(d =>
                d.DepartmentName.ToLower() ==
                dto.DepartmentName.Trim().ToLower());

        if (nameExists)
            throw new InvalidOperationException(
                "Department name already exists.");

        var department = new Department
        {
            DepartmentName = dto.DepartmentName.Trim(),
            Description = dto.Description,
            ImageUrl = dto.ImageUrl,
            IsActive = true,
            CreatedAt = DateTime.UtcNow
        };

        _context.Departments.Add(department);
        await _context.SaveChangesAsync();

        return new DepartmentDto
        {
            DepartmentId = department.DepartmentId,
            DepartmentName = department.DepartmentName,
            Description = department.Description,
            ImageUrl = department.ImageUrl,
            IsActive = department.IsActive,
            CreatedAt = department.CreatedAt,
            UpdatedAt = department.UpdatedAt,
            DoctorCount = 0
        };
    }

    public async Task<DepartmentDto?> UpdateAsync(
        int id,
        UpdateDepartmentDto dto)
    {
        var department = await _context.Departments
            .FirstOrDefaultAsync(d => d.DepartmentId == id);

        if (department == null)
            return null;

        var nameExists = await _context.Departments
            .AnyAsync(d =>
                d.DepartmentId != id &&
                d.DepartmentName.ToLower() ==
                dto.DepartmentName.Trim().ToLower());

        if (nameExists)
            throw new InvalidOperationException(
                "Department name already exists.");

        department.DepartmentName = dto.DepartmentName.Trim();
        department.Description = dto.Description;
        department.ImageUrl = dto.ImageUrl;
        department.IsActive = dto.IsActive;
        department.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        return await GetByIdAsync(id);
    }

    public async Task<bool> DeleteAsync(int id)
    {
        var department = await _context.Departments
            .Include(d => d.Doctors)
            .FirstOrDefaultAsync(d => d.DepartmentId == id);

        if (department == null)
            return false;

        if (department.Doctors.Any())
        {
            throw new InvalidOperationException(
                "Cannot delete department because it has doctors.");
        }

        _context.Departments.Remove(department);

        await _context.SaveChangesAsync();

        return true;
    }
}