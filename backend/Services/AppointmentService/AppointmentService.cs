using backend.Data;
using backend.DTOs.Appointment;
using Microsoft.EntityFrameworkCore;

namespace backend.Services.AppointmentService;

public class AppointmentService : IAppointmentService
{
    private readonly HospitalDbContext _context;

    public AppointmentService(HospitalDbContext context)
    {
        _context = context;
    }

    // =========================================================
    // GET MY APPOINTMENTS
    // =========================================================
    public async Task<List<AppointmentDto>> GetMyAppointmentsAsync(
        int userId)
    {
        var patient = await _context.Patients
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.UserId == userId);

        if (patient == null)
        {
            return new List<AppointmentDto>();
        }

        var appointments = await _context.Appointments
            .Where(x => x.PatientId == patient.PatientId)
            .Include(x => x.Doctor)
                .ThenInclude(x => x.User)
            .Include(x => x.Department)
            .Include(x => x.Service)
            .Include(x => x.Slot)
            .AsNoTracking()
            .OrderByDescending(x => x.AppointmentDate)
            .ToListAsync();

        return appointments.Select(MapToAppointmentDto).ToList();
    }


    // =========================================================
    // GET APPOINTMENT DETAIL
    // =========================================================
    public async Task<AppointmentDetailDto?> GetAppointmentByIdAsync(
        int userId,
        int appointmentId)
    {
        var patient = await _context.Patients
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.UserId == userId);

        if (patient == null)
        {
            return null;
        }

        var appointment = await _context.Appointments
            .Where(x =>
                x.AppointmentId == appointmentId &&
                x.PatientId == patient.PatientId)
            .Include(x => x.Patient)
                .ThenInclude(x => x.User)
            .Include(x => x.Doctor)
                .ThenInclude(x => x.User)
            .Include(x => x.Department)
            .Include(x => x.Service)
            .Include(x => x.Slot)
            .AsNoTracking()
            .FirstOrDefaultAsync();

        if (appointment == null)
        {
            return null;
        }

        return new AppointmentDetailDto
        {
            AppointmentId =
                appointment.AppointmentId,

            AppointmentCode =
                appointment.AppointmentCode,

            PatientId =
                appointment.PatientId,

            PatientName =
                appointment.Patient.User.FullName,

            DoctorId =
                appointment.DoctorId,

            DoctorName =
                appointment.Doctor.User.FullName,

            DepartmentId =
                appointment.DepartmentId,

            DepartmentName =
                appointment.Department.DepartmentName,

            ServiceId =
                appointment.ServiceId,

            ServiceName =
                appointment.Service.ServiceName,

            SlotId =
                appointment.SlotId,

            SlotDate =
                appointment.Slot.SlotDate,

            StartTime =
                appointment.Slot.StartTime,

            EndTime =
                appointment.Slot.EndTime,

            AppointmentDate =
                appointment.AppointmentDate,

            Reason =
                appointment.Reason,

            Note =
                appointment.Note,

            Status =
                appointment.Status,

            CreatedAt =
                appointment.CreatedAt,

            CancelledAt =
                appointment.CancelledAt
        };
    }


    // =========================================================
    // GET AVAILABLE SLOTS
    // =========================================================
    public async Task<List<AvailableSlotDto>> GetAvailableSlotsAsync(
        int doctorId,
        DateTime date)
    {
        var targetDate = date.Date;

        var slots = await _context.AppointmentSlots
            .Where(x =>
                x.Schedule.DoctorId == doctorId &&
                x.SlotDate.Date == targetDate &&
                x.Status == "Available" &&
                x.BookedCount < x.MaxPatients)
            .Include(x => x.Schedule)
                .ThenInclude(x => x.Doctor)
                    .ThenInclude(x => x.User)
            .Include(x => x.Schedule)
                .ThenInclude(x => x.Doctor)
                    .ThenInclude(x => x.Department)
            .AsNoTracking()
            .OrderBy(x => x.StartTime)
            .ToListAsync();

        return slots.Select(x => new AvailableSlotDto
        {
            SlotId =
                x.SlotId,

            ScheduleId =
                x.ScheduleId,

            DoctorId =
                x.Schedule.DoctorId,

            DoctorName =
                x.Schedule.Doctor.User.FullName,

            DepartmentId =
                x.Schedule.Doctor.DepartmentId,

            DepartmentName =
                x.Schedule.Doctor.Department.DepartmentName,

            SlotDate =
                x.SlotDate,

            StartTime =
                x.StartTime,

            EndTime =
                x.EndTime,

            Status =
                x.Status,

            MaxPatients =
                x.MaxPatients,

            BookedCount =
                x.BookedCount
        }).ToList();
    }


    // =========================================================
    // CREATE APPOINTMENT
    // =========================================================
    public async Task<AppointmentDto?> CreateAppointmentAsync(
        int userId,
        CreateAppointmentDto dto)
    {
        // -----------------------------------------------------
        // 1. Tìm Patient từ JWT UserId
        // -----------------------------------------------------
        var patient = await _context.Patients
            .FirstOrDefaultAsync(x => x.UserId == userId);

        if (patient == null)
        {
            return null;
        }

        // -----------------------------------------------------
        // 2. Lấy Slot
        // -----------------------------------------------------
        var slot = await _context.AppointmentSlots
            .Include(x => x.Schedule)
                .ThenInclude(x => x.Doctor)
                    .ThenInclude(x => x.User)
            .Include(x => x.Schedule)
                .ThenInclude(x => x.Doctor)
                    .ThenInclude(x => x.Department)
            .FirstOrDefaultAsync(
                x => x.SlotId == dto.SlotId);

        if (slot == null)
        {
            throw new Exception(
                "Không tìm thấy khung giờ khám.");
        }

        // -----------------------------------------------------
        // 3. Kiểm tra Slot còn hoạt động
        // -----------------------------------------------------
        if (slot.Status != "Available")
        {
            throw new Exception(
                "Khung giờ này không còn khả dụng.");
        }

        // -----------------------------------------------------
        // 4. Kiểm tra còn chỗ
        // -----------------------------------------------------
        if (slot.BookedCount >= slot.MaxPatients)
        {
            throw new Exception(
                "Khung giờ này đã đủ số lượng bệnh nhân.");
        }

        // -----------------------------------------------------
        // 5. Kiểm tra ngày giờ
        // -----------------------------------------------------
        var appointmentDate =
            slot.SlotDate.Date + slot.StartTime;

        if (appointmentDate <= DateTime.Now)
        {
            throw new Exception(
                "Không thể đặt lịch ở thời gian đã qua.");
        }

        // -----------------------------------------------------
        // 6. Kiểm tra Doctor
        // -----------------------------------------------------
        if (slot.Schedule.DoctorId != dto.DoctorId)
        {
            throw new Exception(
                "Bác sĩ không khớp với khung giờ đã chọn.");
        }

        // -----------------------------------------------------
        // 7. Kiểm tra Department
        // -----------------------------------------------------
        if (slot.Schedule.Doctor.DepartmentId !=
            dto.DepartmentId)
        {
            throw new Exception(
                "Khoa không khớp với bác sĩ.");
        }

        // -----------------------------------------------------
        // 8. Kiểm tra bệnh nhân đã đặt slot này chưa
        // -----------------------------------------------------
        var alreadyBooked =
            await _context.Appointments
                .AnyAsync(x =>
                    x.PatientId == patient.PatientId &&
                    x.SlotId == dto.SlotId &&
                    x.Status != "Cancelled");

        if (alreadyBooked)
        {
            throw new Exception(
                "Bạn đã đặt khung giờ này.");
        }

        // -----------------------------------------------------
        // 9. Tạo mã Appointment
        // -----------------------------------------------------
        var appointmentCode =
            $"APT{DateTime.Now:yyyyMMddHHmmssfff}";

        // -----------------------------------------------------
        // 10. Tạo Appointment
        // -----------------------------------------------------
        var appointment = new Models.Appointment
        {
            PatientId =
                patient.PatientId,

            DoctorId =
                dto.DoctorId,

            DepartmentId =
                dto.DepartmentId,

            ServiceId =
                dto.ServiceId,

            SlotId =
                dto.SlotId,

            AppointmentCode =
                appointmentCode,

            AppointmentDate =
                appointmentDate,

            Reason =
                dto.Reason,

            Status =
                "Pending",

            Note =
                dto.Note,

            CreatedAt =
                DateTime.Now
        };

        _context.Appointments.Add(appointment);

        // -----------------------------------------------------
        // 11. Tăng BookedCount
        // -----------------------------------------------------
        slot.BookedCount++;

        // Nếu đã đủ người
        if (slot.BookedCount >= slot.MaxPatients)
        {
            slot.Status = "Full";
        }

        await _context.SaveChangesAsync();

        return MapToAppointmentDto(
            appointment,
            slot);
    }


    // =========================================================
    // CANCEL APPOINTMENT
    // =========================================================
    public async Task<bool> CancelAppointmentAsync(
        int userId,
        int appointmentId)
    {
        var patient = await _context.Patients
            .FirstOrDefaultAsync(x => x.UserId == userId);

        if (patient == null)
        {
            return false;
        }

        var appointment = await _context.Appointments
            .Include(x => x.Slot)
            .FirstOrDefaultAsync(x =>
                x.AppointmentId == appointmentId &&
                x.PatientId == patient.PatientId);

        if (appointment == null)
        {
            return false;
        }

        if (appointment.Status == "Cancelled")
        {
            return false;
        }

        if (appointment.Status == "Completed")
        {
            throw new Exception(
                "Không thể hủy lịch đã hoàn thành.");
        }

        // Không cho hủy lịch đã qua
        if (appointment.AppointmentDate <= DateTime.Now)
        {
            throw new Exception(
                "Không thể hủy lịch đã đến thời gian khám.");
        }

        // -----------------------------------------------------
        // Hủy Appointment
        // -----------------------------------------------------
        appointment.Status = "Cancelled";

        appointment.CancelledAt =
            DateTime.Now;

        // -----------------------------------------------------
        // Trả lại Slot
        // -----------------------------------------------------
        if (appointment.Slot.BookedCount > 0)
        {
            appointment.Slot.BookedCount--;
        }

        // Nếu slot trước đó Full
        if (appointment.Slot.BookedCount <
            appointment.Slot.MaxPatients)
        {
            appointment.Slot.Status = "Available";
        }

        await _context.SaveChangesAsync();

        return true;
    }


    // =========================================================
    // MAP
    // =========================================================
    private static AppointmentDto MapToAppointmentDto(
        Models.Appointment appointment)
    {
        return new AppointmentDto
        {
            AppointmentId =
                appointment.AppointmentId,

            AppointmentCode =
                appointment.AppointmentCode,

            PatientId =
                appointment.PatientId,

            DoctorId =
                appointment.DoctorId,

            DoctorName =
                appointment.Doctor.User.FullName,

            DepartmentId =
                appointment.DepartmentId,

            DepartmentName =
                appointment.Department.DepartmentName,

            ServiceId =
                appointment.ServiceId,

            SlotId =
                appointment.SlotId,

            AppointmentDate =
                appointment.AppointmentDate,

            Reason =
                appointment.Reason,

            Note =
                appointment.Note,

            Status =
                appointment.Status,

            CreatedAt =
                appointment.CreatedAt,

            CancelledAt =
                appointment.CancelledAt
        };
    }


    private static AppointmentDto MapToAppointmentDto(
        Models.Appointment appointment,
        Models.AppointmentSlot slot)
    {
        return new AppointmentDto
        {
            AppointmentId =
                appointment.AppointmentId,

            AppointmentCode =
                appointment.AppointmentCode,

            PatientId =
                appointment.PatientId,

            DoctorId =
                appointment.DoctorId,

            DoctorName =
                slot.Schedule.Doctor.User.FullName,

            DepartmentId =
                appointment.DepartmentId,

            DepartmentName =
                slot.Schedule.Doctor
                    .Department.DepartmentName,

            ServiceId =
                appointment.ServiceId,

            SlotId =
                appointment.SlotId,

            AppointmentDate =
                appointment.AppointmentDate,

            Reason =
                appointment.Reason,

            Note =
                appointment.Note,

            Status =
                appointment.Status,

            CreatedAt =
                appointment.CreatedAt,

            CancelledAt =
                appointment.CancelledAt
        };
    }
}