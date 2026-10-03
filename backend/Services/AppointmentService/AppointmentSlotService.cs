using backend.Data;
using backend.DTOs.Appointment;
using backend.Models;
using Microsoft.EntityFrameworkCore;

namespace backend.Services.AppointmentService;

public class AppointmentSlotService : IAppointmentSlotService
{
    private readonly HospitalDbContext _context;

    public AppointmentSlotService(HospitalDbContext context)
    {
        _context = context;
    }

    public async Task<List<AppointmentSlotDto>> GetAllAsync()
    {
        var slots = await _context.AppointmentSlots
            .Include(slot => slot.Schedule)
                .ThenInclude(schedule => schedule.Doctor)
                    .ThenInclude(doctor => doctor.User)
            .AsNoTracking()
            .OrderBy(slot => slot.SlotDate)
            .ThenBy(slot => slot.StartTime)
            .ToListAsync();

        return slots.Select(Map).ToList();
    }

    public async Task<AppointmentSlotDto?> GetByIdAsync(int id)
    {
        var slot = await _context.AppointmentSlots
            .Include(item => item.Schedule)
                .ThenInclude(schedule => schedule.Doctor)
                    .ThenInclude(doctor => doctor.User)
            .AsNoTracking()
            .FirstOrDefaultAsync(item => item.SlotId == id);

        return slot == null ? null : Map(slot);
    }

    public async Task<AppointmentSlotDto> CreateAsync(
        CreateAppointmentSlotDto dto)
    {
        var schedule = await ValidateScheduleWindowAsync(
            dto.ScheduleId,
            dto.SlotDate,
            dto.StartTime,
            dto.EndTime);

        var overlap = await _context.AppointmentSlots.AnyAsync(slot =>
            slot.ScheduleId == dto.ScheduleId &&
            slot.SlotDate == dto.SlotDate.Date &&
            dto.StartTime < slot.EndTime &&
            dto.EndTime > slot.StartTime);

        if (overlap)
        {
            throw new InvalidOperationException("Khung giờ bị trùng với slot đã có.");
        }

        var slot = new AppointmentSlot
        {
            ScheduleId = schedule.ScheduleId,
            SlotDate = dto.SlotDate.Date,
            StartTime = dto.StartTime,
            EndTime = dto.EndTime,
            MaxPatients = dto.MaxPatients,
            Status = "Available",
            BookedCount = 0
        };

        _context.AppointmentSlots.Add(slot);
        await _context.SaveChangesAsync();
        return (await GetByIdAsync(slot.SlotId))!;
    }

    public async Task<AppointmentSlotDto?> UpdateAsync(
        int id,
        UpdateAppointmentSlotDto dto)
    {
        var slot = await _context.AppointmentSlots
            .Include(item => item.Schedule)
            .Include(item => item.Appointments)
            .FirstOrDefaultAsync(item => item.SlotId == id);

        if (slot == null)
        {
            return null;
        }

        await ValidateScheduleWindowAsync(
            slot.ScheduleId,
            dto.SlotDate,
            dto.StartTime,
            dto.EndTime);

        if (dto.MaxPatients < slot.BookedCount)
        {
            throw new InvalidOperationException(
                "Sức chứa không được thấp hơn số bệnh nhân đã đặt.");
        }

        var hasAppointments = slot.Appointments.Count > 0;
        var changedAppointmentTime =
            slot.SlotDate.Date != dto.SlotDate.Date ||
            slot.StartTime != dto.StartTime ||
            slot.EndTime != dto.EndTime;

        if (hasAppointments && changedAppointmentTime)
        {
            throw new InvalidOperationException(
                "Không thể đổi ngày hoặc giờ của slot đã có lịch hẹn.");
        }

        var overlap = await _context.AppointmentSlots.AnyAsync(item =>
            item.SlotId != id &&
            item.ScheduleId == slot.ScheduleId &&
            item.SlotDate == dto.SlotDate.Date &&
            dto.StartTime < item.EndTime &&
            dto.EndTime > item.StartTime);

        if (overlap)
        {
            throw new InvalidOperationException("Khung giờ bị trùng với slot đã có.");
        }

        slot.SlotDate = dto.SlotDate.Date;
        slot.StartTime = dto.StartTime;
        slot.EndTime = dto.EndTime;
        slot.MaxPatients = dto.MaxPatients;
        slot.Status = slot.BookedCount >= slot.MaxPatients
            ? "Full"
            : dto.Status;

        await _context.SaveChangesAsync();
        return await GetByIdAsync(id);
    }

    public async Task<bool> DeleteAsync(int id)
    {
        var slot = await _context.AppointmentSlots
            .Include(item => item.Appointments)
            .FirstOrDefaultAsync(item => item.SlotId == id);

        if (slot == null)
        {
            return false;
        }

        if (slot.Appointments.Count > 0)
        {
            throw new InvalidOperationException(
                "Không thể xóa slot đã có lịch hẹn; hãy chuyển slot sang ngừng nhận đặt.");
        }

        _context.AppointmentSlots.Remove(slot);
        await _context.SaveChangesAsync();
        return true;
    }

    private async Task<DoctorSchedule> ValidateScheduleWindowAsync(
        int scheduleId,
        DateTime slotDate,
        TimeSpan startTime,
        TimeSpan endTime)
    {
        if (startTime >= endTime)
        {
            throw new InvalidOperationException("Giờ bắt đầu phải trước giờ kết thúc.");
        }

        var schedule = await _context.DoctorSchedules
            .FirstOrDefaultAsync(item => item.ScheduleId == scheduleId);

        if (schedule == null)
        {
            throw new InvalidOperationException("Không tìm thấy lịch làm việc.");
        }

        if (!schedule.IsActive || schedule.Status != "Approved")
        {
            throw new InvalidOperationException("Chỉ lịch làm việc đã duyệt mới tạo được slot.");
        }

        if (slotDate.Date < DateTime.Today || (int)slotDate.DayOfWeek != schedule.DayOfWeek)
        {
            throw new InvalidOperationException("Ngày slot phải từ hôm nay và trùng ngày làm việc.");
        }

        if (startTime < schedule.StartTime || endTime > schedule.EndTime)
        {
            throw new InvalidOperationException("Thời gian slot phải nằm trong giờ làm việc đã duyệt.");
        }

        return schedule;
    }

    private static AppointmentSlotDto Map(AppointmentSlot slot)
    {
        return new AppointmentSlotDto
        {
            SlotId = slot.SlotId,
            ScheduleId = slot.ScheduleId,
            DoctorId = slot.Schedule.DoctorId,
            DoctorName = slot.Schedule.Doctor.User.FullName,
            DoctorCode = slot.Schedule.Doctor.DoctorCode,
            SlotDate = slot.SlotDate,
            StartTime = slot.StartTime,
            EndTime = slot.EndTime,
            Status = slot.Status,
            MaxPatients = slot.MaxPatients,
            BookedCount = slot.BookedCount
        };
    }
}