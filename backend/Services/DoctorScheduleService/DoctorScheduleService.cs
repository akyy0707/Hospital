using backend.Data;
using backend.DTOs.DoctorSchedules;
using backend.Models;
using backend.Services.AppointmentService;
using backend.Services.Notification;
using Microsoft.EntityFrameworkCore;

namespace backend.Services;

public class DoctorScheduleService : IDoctorScheduleService
{
    private readonly HospitalDbContext _context;
    private readonly IAppointmentSlotGenerationService _slotGenerationService;

    private readonly INotificationService _notifications;

    public DoctorScheduleService(
        HospitalDbContext context,
        IAppointmentSlotGenerationService slotGenerationService,
        INotificationService notifications)
    {
        _context = context;
        _slotGenerationService = slotGenerationService;
        _notifications = notifications;
    }

    public async Task<List<DoctorScheduleDto>> GetAllAsync()
    {
        return await _context.DoctorSchedules
            .AsNoTracking()
            .Select(s => new DoctorScheduleDto
            {
                ScheduleId = s.ScheduleId,
                DoctorId = s.DoctorId,
                DoctorName = s.Doctor.User.FullName,
                DoctorCode = s.Doctor.DoctorCode,
                DepartmentId = s.Doctor.DepartmentId,
                DepartmentName = s.Doctor.Department.DepartmentName,
                DayOfWeek = s.DayOfWeek,
                StartTime = s.StartTime,
                EndTime = s.EndTime,
                DurationMinutes = s.DurationMinutes,
                Session = s.Session,
                MaxPatients = s.MaxPatients,
                IsActive = s.IsActive,
                Status = s.Status,
                RejectionReason = s.RejectionReason
            })
            .ToListAsync();
    }

    public async Task<List<DoctorScheduleDto>> GetPendingAsync()
    {
        return (await GetAllAsync())
            .Where(schedule => schedule.Status == "Pending")
            .ToList();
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
                DoctorName = s.Doctor.User.FullName,
                DoctorCode = s.Doctor.DoctorCode,
                DepartmentId = s.Doctor.DepartmentId,
                DepartmentName = s.Doctor.Department.DepartmentName,
                DayOfWeek = s.DayOfWeek,
                StartTime = s.StartTime,
                EndTime = s.EndTime,
                DurationMinutes = s.DurationMinutes,
                Session = s.Session,
                MaxPatients = s.MaxPatients,
                IsActive = s.IsActive,
                Status = s.Status,
                RejectionReason = s.RejectionReason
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
                DoctorName = s.Doctor.User.FullName,
                DoctorCode = s.Doctor.DoctorCode,
                DepartmentId = s.Doctor.DepartmentId,
                DepartmentName = s.Doctor.Department.DepartmentName,
                DayOfWeek = s.DayOfWeek,
                StartTime = s.StartTime,
                EndTime = s.EndTime,
                DurationMinutes = s.DurationMinutes,
                Session = s.Session,
                MaxPatients = s.MaxPatients,
                IsActive = s.IsActive,
                Status = s.Status,
                RejectionReason = s.RejectionReason
            })
            .ToListAsync();
    }

    public async Task<List<DoctorScheduleDto>> GetMySchedulesAsync(int userId)
    {
        var doctorId = await _context.Doctors
            .Where(d => d.UserId == userId)
            .Select(d => (int?)d.DoctorId)
            .FirstOrDefaultAsync();

        return doctorId == null
            ? new List<DoctorScheduleDto>()
            : await GetByDoctorIdAsync(doctorId.Value);
    }

    public async Task<DoctorScheduleDto?> CreateMyScheduleAsync(
        int userId,
        CreateDoctorScheduleDto dto)
    {
        var doctorId = await _context.Doctors
            .Where(d => d.UserId == userId)
            .Select(d => (int?)d.DoctorId)
            .FirstOrDefaultAsync();

        if (doctorId == null)
        {
            return null;
        }

        dto.DoctorId = doctorId.Value;
        return await CreateAsync(dto, "Pending", false);
    }

    public async Task<bool> CancelMyScheduleAsync(int userId, int scheduleId)
    {
        var schedule = await _context.DoctorSchedules
            .Include(s => s.Doctor)
            .Include(s => s.AppointmentSlots)
            .FirstOrDefaultAsync(s =>
                s.ScheduleId == scheduleId &&
                s.Doctor.UserId == userId);

        if (schedule == null)
        {
            return false;
        }

        schedule.IsActive = false;
        schedule.Status = "Cancelled";
        foreach (var slot in schedule.AppointmentSlots.Where(slot => slot.Status == "Available"))
        {
            slot.Status = "Unavailable";
        }
        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<DoctorScheduleDto> CreateAsync(
        CreateDoctorScheduleDto dto)
    {
        return await CreateAsync(dto, "Approved", true);
    }

    private async Task<DoctorScheduleDto> CreateAsync(
        CreateDoctorScheduleDto dto,
        string status,
        bool isActive)
    {
        if (dto.StartTime >= dto.EndTime)
        {
            throw new InvalidOperationException(
                "Start time must be earlier than end time.");
        }

        ValidateDuration(dto.DurationMinutes, dto.StartTime, dto.EndTime);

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
            DurationMinutes = dto.DurationMinutes,
            Session = dto.Session,
            MaxPatients = dto.MaxPatients,
            IsActive = isActive,
            Status = status
        };

        _context.DoctorSchedules.Add(schedule);

        await _context.SaveChangesAsync();

        if (schedule.Status == "Approved" && schedule.IsActive)
        {
            await _slotGenerationService.EnsureRollingWindowAsync(
                schedule.DoctorId);

        await _notifications.TryNotifyDoctorAsync(_context, schedule.DoctorId, "Lịch làm việc đã được duyệt", "Lịch làm việc của bạn đã được phê duyệt.", "APPOINTMENT", schedule.ScheduleId);
        }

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

        ValidateDuration(dto.DurationMinutes, dto.StartTime, dto.EndTime);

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
        schedule.DurationMinutes = dto.DurationMinutes;
        schedule.Session = dto.Session;
        schedule.MaxPatients = dto.MaxPatients;
        schedule.IsActive = schedule.Status == "Approved" && dto.IsActive;

        await _context.SaveChangesAsync();

        if (schedule.Status == "Approved" && schedule.IsActive)
        {
            await _slotGenerationService.EnsureRollingWindowAsync(
                schedule.DoctorId);
        }

        return await GetByIdAsync(id);
    }

    public async Task<DoctorScheduleDto?> ApproveAsync(int scheduleId)
    {
        var schedule = await _context.DoctorSchedules
            .FirstOrDefaultAsync(s => s.ScheduleId == scheduleId);

        if (schedule == null)
        {
            return null;
        }

        if (schedule.Status != "Pending")
        {
            throw new InvalidOperationException("Chỉ lịch đang chờ duyệt mới được phê duyệt.");
        }

        var overlapsApprovedSchedule = await _context.DoctorSchedules
            .AnyAsync(other =>
                other.ScheduleId != scheduleId &&
                other.DoctorId == schedule.DoctorId &&
                other.Status == "Approved" &&
                other.IsActive &&
                other.DayOfWeek == schedule.DayOfWeek &&
                schedule.StartTime < other.EndTime &&
                schedule.EndTime > other.StartTime);

        if (overlapsApprovedSchedule)
        {
            throw new InvalidOperationException(
                "Không thể duyệt lịch vì bị trùng với lịch đã duyệt khác.");
        }

        schedule.Status = "Approved";
        schedule.RejectionReason = null;
        schedule.IsActive = true;
        await _context.SaveChangesAsync();
        await _slotGenerationService.EnsureRollingWindowAsync(
            schedule.DoctorId);
        return await GetByIdAsync(scheduleId);
    }

    public async Task<DoctorScheduleDto?> RejectAsync(
        int scheduleId,
        string reason)
    {
        var schedule = await _context.DoctorSchedules
            .FirstOrDefaultAsync(s => s.ScheduleId == scheduleId);

        if (schedule == null)
        {
            return null;
        }

        if (schedule.Status != "Pending")
        {
            throw new InvalidOperationException("Chỉ lịch đang chờ duyệt mới được từ chối.");
        }

        if (string.IsNullOrWhiteSpace(reason))
        {
            throw new InvalidOperationException("Vui lòng nhập lý do từ chối.");
        }

        schedule.Status = "Rejected";
        schedule.RejectionReason = reason.Trim();
        schedule.IsActive = false;
        await _context.SaveChangesAsync();

        await _notifications.TryNotifyDoctorAsync(_context, schedule.DoctorId, "Lịch làm việc bị từ chối", $"Lịch làm việc của bạn bị từ chối: {schedule.RejectionReason}", "APPOINTMENT", schedule.ScheduleId);
        return await GetByIdAsync(scheduleId);
    }

    public async Task<DoctorScheduleDto?> CancelAsync(int scheduleId)
    {
        var schedule = await _context.DoctorSchedules
            .Include(item => item.AppointmentSlots)
            .FirstOrDefaultAsync(s => s.ScheduleId == scheduleId);

        if (schedule == null)
        {
            return null;
        }

        schedule.Status = "Cancelled";
        schedule.IsActive = false;
        foreach (var slot in schedule.AppointmentSlots.Where(slot => slot.Status == "Available"))
        {
            slot.Status = "Unavailable";
        }
        await _context.SaveChangesAsync();
        return await GetByIdAsync(scheduleId);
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

    private static void ValidateDuration(
        int durationMinutes,
        TimeSpan startTime,
        TimeSpan endTime)
    {
        if (durationMinutes <= 0 || durationMinutes > 480)
        {
            throw new InvalidOperationException(
                "Thời lượng mỗi lượt khám phải từ 1 đến 480 phút.");
        }

        if (TimeSpan.FromMinutes(durationMinutes) > endTime - startTime)
        {
            throw new InvalidOperationException(
                "Thời lượng mỗi lượt khám không được dài hơn ca làm việc.");
        }
    }
}