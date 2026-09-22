using backend.Data;
using backend.DTOs.Doctors;
using backend.Models;
using Microsoft.EntityFrameworkCore;

namespace backend.Services;

public class DoctorService : IDoctorService
{
    private readonly HospitalDbContext _context;

    public DoctorService(HospitalDbContext context)
    {
        _context = context;
    }

    public async Task<List<DoctorDto>> GetAllAsync()
    {
        return await _context.Doctors
            .AsNoTracking()
            .Select(d => new DoctorDto
            {
                DoctorId = d.DoctorId,
                UserId = d.UserId,
                FullName = d.User.FullName,
                DepartmentId = d.DepartmentId,
                DoctorCode = d.DoctorCode,
                Degree = d.Degree,
                Position = d.Position,
                Specialization = d.Specialization,
                ExperienceYears = d.ExperienceYears,
                Introduction = d.Introduction,
                ConsultationFee = d.ConsultationFee,
                IsActive = d.IsActive,
                CreatedAt = d.CreatedAt,
                UpdatedAt = d.UpdatedAt,
                DepartmentName = d.Department.DepartmentName
            })
            .ToListAsync();
    }

    public async Task<DoctorDto?> GetByIdAsync(int id)
    {
        return await _context.Doctors
            .AsNoTracking()
            .Where(d => d.DoctorId == id)
            .Select(d => new DoctorDto
            {
                DoctorId = d.DoctorId,
                UserId = d.UserId,
                FullName = d.User.FullName,
                DepartmentId = d.DepartmentId,
                DoctorCode = d.DoctorCode,
                Degree = d.Degree,
                Position = d.Position,
                Specialization = d.Specialization,
                ExperienceYears = d.ExperienceYears,
                Introduction = d.Introduction,
                ConsultationFee = d.ConsultationFee,
                IsActive = d.IsActive,
                CreatedAt = d.CreatedAt,
                UpdatedAt = d.UpdatedAt,
                DepartmentName = d.Department.DepartmentName
            })
            .FirstOrDefaultAsync();
    }

    public async Task<DoctorDto> CreateAsync(
        CreateDoctorDto dto)
    {
        var userExists = await _context.Users
    .AnyAsync(u => u.UserId == dto.UserId);

        if (!userExists)
        {
            throw new InvalidOperationException(
                "User does not exist.");
        }
        var departmentExists =
            await _context.Departments
                .AnyAsync(d =>
                    d.DepartmentId == dto.DepartmentId);

        if (!departmentExists)
            throw new InvalidOperationException(
                "Department does not exist.");

        var doctorCodeExists =
            await _context.Doctors
                .AnyAsync(d =>
                    d.DoctorCode.ToLower() ==
                    dto.DoctorCode.Trim().ToLower());

        if (doctorCodeExists)
            throw new InvalidOperationException(
                "Doctor code already exists.");

        var userAlreadyDoctor =
            await _context.Doctors
                .AnyAsync(d => d.UserId == dto.UserId);

        if (userAlreadyDoctor)
            throw new InvalidOperationException(
                "This user is already a doctor.");


        var doctor = new Doctor
        {
            UserId = dto.UserId,
            DepartmentId = dto.DepartmentId,
            DoctorCode = dto.DoctorCode.Trim(),
            Degree = dto.Degree,
            Position = dto.Position,
            Specialization = dto.Specialization,
            ExperienceYears = dto.ExperienceYears,
            Introduction = dto.Introduction,
            ConsultationFee = dto.ConsultationFee,
            IsActive = dto.IsActive,
            CreatedAt = DateTime.UtcNow
        };

        _context.Doctors.Add(doctor);

        await _context.SaveChangesAsync();

        return (await GetByIdAsync(doctor.DoctorId))!;
    }

    public async Task<DoctorDto?> UpdateAsync(
        int id,
        UpdateDoctorDto dto)
    {
        var doctor = await _context.Doctors
            .FirstOrDefaultAsync(d =>
                d.DoctorId == id);

        if (doctor == null)
            return null;

        var departmentExists =
            await _context.Departments
                .AnyAsync(d =>
                    d.DepartmentId == dto.DepartmentId);

        if (!departmentExists)
            throw new InvalidOperationException(
                "Department does not exist.");

        var doctorCodeExists =
            await _context.Doctors
                .AnyAsync(d =>
                    d.DoctorId != id &&
                    d.DoctorCode.ToLower() ==
                    dto.DoctorCode.Trim().ToLower());

        if (doctorCodeExists)
            throw new InvalidOperationException(
                "Doctor code already exists.");

        doctor.DepartmentId = dto.DepartmentId;
        doctor.DoctorCode = dto.DoctorCode.Trim();
        doctor.Degree = dto.Degree;
        doctor.Position = dto.Position;
        doctor.Specialization = dto.Specialization;
        doctor.ExperienceYears = dto.ExperienceYears;
        doctor.Introduction = dto.Introduction;
        doctor.ConsultationFee = dto.ConsultationFee;
        doctor.IsActive = dto.IsActive;
        doctor.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        return await GetByIdAsync(id);
    }

    public async Task<bool> DeleteAsync(int id)
    {
        var doctor = await _context.Doctors
            .Include(d => d.DoctorSchedules)
            .FirstOrDefaultAsync(d =>
                d.DoctorId == id);

        if (doctor == null)
            return false;

        if (doctor.DoctorSchedules.Any())
        {
            throw new InvalidOperationException(
                "Cannot delete doctor because doctor has schedules.");
        }

        _context.Doctors.Remove(doctor);

        await _context.SaveChangesAsync();

        return true;
    }
}