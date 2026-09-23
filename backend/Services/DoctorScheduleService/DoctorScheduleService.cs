using backend.Data;
using backend.DTOs.DoctorSchedules;
using backend.Models;
using Microsoft.EntityFrameworkCore;

namespace backend.Services;

public class DoctorScheduleService : IDoctorScheduleService
{
    private readonly HospitalDbContext _context;

    public DoctorScheduleService(
        HospitalDbContext context)
    {
        _context = context;
    }

    public async Task<List<DoctorScheduleDto>> GetAllAsync()
    {
        return await _context.DoctorSchedules
            .AsNoTracking()
            .Select(s => new DoctorScheduleDto
            {
                ScheduleId = s.ScheduleId,
                DoctorId = s.DoctorId,
                DayOfWeek = s.DayOfWeek,
                StartTime = s.StartTime,
                EndTime = s.EndTime,
                Session = s.Session,
                MaxPatients = s.MaxPatients,
                IsActive = s.IsActive
            })
            .ToListAsync();
    }

    public async Task<DoctorScheduleDto?> GetByIdAsync(
        int id)
    {
        return await _context.DoctorSchedules
            .AsNoTracking()
            .Where(s => s.ScheduleId == id)
            .Select(s => new DoctorScheduleDto
            {
                ScheduleId = s.ScheduleId,
                DoctorId = s.DoctorId,
                DayOfWeek = s.DayOfWeek,
                StartTime = s.StartTime,
                EndTime = s.EndTime,
                Session = s.Session,
                MaxPatients = s.MaxPatients,
                IsActive = s.IsActive
            })
            .FirstOrDefaultAsync();
    }

    public async Task<List<DoctorScheduleDto>> GetByDoctorIdAsync(
        int doctorId)
    {
        return await _context.DoctorSchedules
            .AsNoTracking()
            .Where(s => s.DoctorId == doctorId)
            .Select(s => new DoctorScheduleDto
            {
                ScheduleId = s.ScheduleId,
                DoctorId = s.DoctorId,
                DayOfWeek = s.DayOfWeek,
                StartTime = s.StartTime,
                EndTime = s.EndTime,
                Session = s.Session,
                MaxPatients = s.MaxPatients,
                IsActive = s.IsActive
            })
            .ToListAsync();
    }

    public async Task<DoctorScheduleDto> CreateAsync(
        CreateDoctorScheduleDto dto)
    {
        if (dto.StartTime >= dto.EndTime)
        {
            throw new InvalidOperationException(
                "Start time must be earlier than end time.");
        }

        var doctorExists =
            await _context.Doctors
                .AnyAsync(d =>
                    d.DoctorId == dto.DoctorId);

        if (!doctorExists)
            throw new InvalidOperationException(
                "Doctor does not exist.");

        var overlap = await _context.DoctorSchedules
            .AnyAsync(s =>
                s.DoctorId == dto.DoctorId &&
                s.DayOfWeek == dto.DayOfWeek &&
                s.IsActive &&
                dto.StartTime < s.EndTime &&
                dto.EndTime > s.StartTime);

        if (overlap)
            throw new InvalidOperationException(
                "Doctor already has an overlapping schedule.");

        var schedule = new DoctorSchedule
        {
            DoctorId = dto.DoctorId,
            DayOfWeek = dto.DayOfWeek,
            StartTime = dto.StartTime,
            EndTime = dto.EndTime,
            Session = dto.Session,
            MaxPatients = dto.MaxPatients,
            IsActive = dto.IsActive
        };

        _context.DoctorSchedules.Add(schedule);

        await _context.SaveChangesAsync();

        return (await GetByIdAsync(schedule.ScheduleId))!;
    }

    public async Task<DoctorScheduleDto?> UpdateAsync(
        int id,
        UpdateDoctorScheduleDto dto)
    {
        if (dto.StartTime >= dto.EndTime)
        {
            throw new InvalidOperationException(
                "Start time must be earlier than end time.");
        }

        var schedule = await _context.DoctorSchedules
            .FirstOrDefaultAsync(s =>
                s.ScheduleId == id);

        if (schedule == null)
            return null;

        var overlap = await _context.DoctorSchedules
            .AnyAsync(s =>
                s.ScheduleId != id &&
                s.DoctorId == schedule.DoctorId &&
                s.DayOfWeek == dto.DayOfWeek &&
                s.IsActive &&
                dto.StartTime < s.EndTime &&
                dto.EndTime > s.StartTime);

        if (overlap)
            throw new InvalidOperationException(
                "Doctor already has an overlapping schedule.");

        schedule.DayOfWeek = dto.DayOfWeek;
        schedule.StartTime = dto.StartTime;
        schedule.EndTime = dto.EndTime;
        schedule.Session = dto.Session;
        schedule.MaxPatients = dto.MaxPatients;
        schedule.IsActive = dto.IsActive;

        await _context.SaveChangesAsync();

        return await GetByIdAsync(id);
    }

    public async Task<bool> DeleteAsync(int id)
    {
        var schedule = await _context.DoctorSchedules
            .Include(s => s.AppointmentSlots)
            .FirstOrDefaultAsync(s =>
                s.ScheduleId == id);

        if (schedule == null)
            return false;

        if (schedule.AppointmentSlots.Any())
        {
            throw new InvalidOperationException(
                "Cannot delete schedule because appointment slots exist.");
        }

        _context.DoctorSchedules.Remove(schedule);

        await _context.SaveChangesAsync();

        return true;
    }
}