using backend.Data;
using backend.DTOs.Appointment;
using System.Data;
using backend.Services.Notification;
using Microsoft.EntityFrameworkCore;

namespace backend.Services.AppointmentService;

public class AppointmentService : IAppointmentService
{
    private readonly HospitalDbContext _context;
    private readonly IAppointmentSlotGenerationService _slotGenerationService;

    private readonly INotificationService _notifications;

    public AppointmentService(
        HospitalDbContext context,
        IAppointmentSlotGenerationService slotGenerationService,
        INotificationService notifications)
    {
        _context = context;
        _slotGenerationService = slotGenerationService;
        _notifications = notifications;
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

    public async Task<List<DoctorAppointmentDto>> GetDoctorAppointmentsAsync(
        int userId)
    {
        var doctorId = await _context.Doctors
            .Where(d => d.UserId == userId)
            .Select(d => (int?)d.DoctorId)
            .FirstOrDefaultAsync();

        if (doctorId == null)
        {
            return new List<DoctorAppointmentDto>();
        }

        var appointments = await _context.Appointments
            .Where(a => a.DoctorId == doctorId.Value)
            .Include(a => a.Patient)
                .ThenInclude(p => p.User)
            .Include(a => a.Department)
            .Include(a => a.Service)
            .Include(a => a.Slot)
            .AsNoTracking()
            .OrderBy(a => a.AppointmentDate)
            .ToListAsync();

        return appointments.Select(a => new DoctorAppointmentDto
        {
            AppointmentId = a.AppointmentId,
            AppointmentCode = a.AppointmentCode,
            PatientId = a.PatientId,
            PatientName = a.Patient.User.FullName,
            PatientPhone = a.Patient.User.Phone,
            DepartmentName = a.Department.DepartmentName,
            ServiceName = a.Service?.ServiceName,
            AppointmentDate = a.AppointmentDate,
            StartTime = a.Slot.StartTime,
            EndTime = a.Slot.EndTime,
            Reason = a.Reason,
            Note = a.Note,
            Status = a.Status
        }).ToList();
    }

    public async Task<List<ReceptionAppointmentDto>> GetAllAppointmentsAsync(
        DateTime? date,
        string? status)
    {
        var query = _context.Appointments.AsNoTracking().AsQueryable();

        if (date.HasValue)
        {
            var day = date.Value.Date;
            query = query.Where(a => a.AppointmentDate == day);
        }

        if (!string.IsNullOrWhiteSpace(status))
        {
            var normalized = status.Trim();
            query = query.Where(a => a.Status == normalized);
        }

        var appointments = await query
            .Include(a => a.Patient).ThenInclude(p => p.User)
            .Include(a => a.Doctor).ThenInclude(d => d.User)
            .Include(a => a.Department)
            .Include(a => a.Service)
            .Include(a => a.Slot)
            .Include(a => a.Encounter)
            .OrderBy(a => a.AppointmentDate)
            .ThenBy(a => a.Slot.StartTime)
            .Take(500)
            .ToListAsync();

        return appointments.Select(a => new ReceptionAppointmentDto
        {
            AppointmentId = a.AppointmentId,
            AppointmentCode = a.AppointmentCode,
            PatientId = a.PatientId,
            PatientName = a.Patient.User.FullName,
            PatientPhone = a.Patient.User.Phone,
            DoctorId = a.DoctorId,
            DoctorName = a.Doctor.User.FullName,
            DepartmentName = a.Department.DepartmentName,
            ServiceName = a.Service?.ServiceName,
            AppointmentDate = a.AppointmentDate,
            StartTime = a.Slot.StartTime,
            EndTime = a.Slot.EndTime,
            Reason = a.Reason,
            Status = a.Status,
            EncounterId = a.Encounter?.EncounterId
        }).ToList();
    }
    public async Task<List<DoctorPatientDto>> GetDoctorPatientsAsync(
        int userId)
    {
        var doctorId = await _context.Doctors
            .Where(d => d.UserId == userId)
            .Select(d => (int?)d.DoctorId)
            .FirstOrDefaultAsync();

        if (doctorId == null)
        {
            return new List<DoctorPatientDto>();
        }

        var appointments = await _context.Appointments
            .Where(a => a.DoctorId == doctorId.Value)
            .Include(a => a.Patient)
                .ThenInclude(p => p.User)
            .AsNoTracking()
            .ToListAsync();

        return appointments
            .GroupBy(a => a.PatientId)
            .Select(group =>
            {
                var patient = group.First().Patient;
                return new DoctorPatientDto
                {
                    PatientId = patient.PatientId,
                    FullName = patient.User.FullName,
                    Phone = patient.User.Phone,
                    Gender = patient.User.Gender,
                    DateOfBirth = patient.User.DateOfBirth,
                    AppointmentCount = group.Count(),
                    LastAppointmentDate = group.Max(a => a.AppointmentDate)
                };
            })
            .OrderByDescending(p => p.LastAppointmentDate)
            .ToList();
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
            appointment.Service?.ServiceName,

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
        await _slotGenerationService.EnsureRollingWindowAsync(doctorId);

        var slots = await _context.AppointmentSlots
            .Where(x =>
                x.Schedule.DoctorId == doctorId &&
                x.Schedule.IsActive &&
                x.Schedule.Status == "Approved" &&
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

    public async Task<List<AutoAvailableSlotDto>> GetAutoAvailableSlotsAsync(
        int departmentId,
        int? serviceId,
        DateTime date)
    {
        await _slotGenerationService.EnsureRollingWindowAsync();

        var departmentExists = await _context.Departments
            .AnyAsync(x => x.DepartmentId == departmentId && x.IsActive);
        if (!departmentExists)
        {
            throw new InvalidOperationException("Khoa không tồn tại hoặc đã ngừng hoạt động.");
        }

        if (serviceId.HasValue)
        {
            var serviceMatches = await _context.Services.AnyAsync(x =>
                x.ServiceId == serviceId.Value &&
                x.DepartmentId == departmentId &&
                x.IsActive);
            if (!serviceMatches)
            {
                throw new InvalidOperationException("Dịch vụ không thuộc khoa đã chọn hoặc đã ngừng hoạt động.");
            }
        }

        var targetDate = date.Date;
        var slots = await _context.AppointmentSlots
            .Where(x =>
                x.Schedule.Doctor.DepartmentId == departmentId &&
                x.Schedule.Doctor.IsActive &&
                x.Schedule.IsActive &&
                x.Schedule.Status == "Approved" &&
                x.SlotDate == targetDate &&
                x.Status == "Available" &&
                x.BookedCount < x.MaxPatients &&
                (targetDate > DateTime.Today || x.StartTime > DateTime.Now.TimeOfDay))
            .GroupBy(x => new { x.StartTime, x.EndTime })
            .Select(group => new AutoAvailableSlotDto
            {
                StartTime = group.Key.StartTime,
                EndTime = group.Key.EndTime,
                AvailableCount = group.Count()
            })
            .OrderBy(x => x.StartTime)
            .ToListAsync();

        return slots;
    }


    // =========================================================
    // CREATE APPOINTMENT
    // =========================================================
    public async Task<AppointmentDto?> CreateAppointmentAsync(
        int userId,
        CreateAppointmentDto dto)
    {
        await using var transaction = _context.Database.CurrentTransaction == null
            ? await _context.Database.BeginTransactionAsync(IsolationLevel.Serializable)
            : null;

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

        if (!slot.Schedule.IsActive || slot.Schedule.Status != "Approved")
        {
            throw new Exception(
                "Lịch làm việc của bác sĩ chưa được duyệt hoặc đã ngừng hoạt động.");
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
        // 8. Kiểm tra dịch vụ thuộc đúng khoa và bác sĩ
        // -----------------------------------------------------
        var service = await _context.Services
            .AsNoTracking()
            .FirstOrDefaultAsync(x =>
                x.ServiceId == dto.ServiceId &&
                x.IsActive);

        if (dto.ServiceId.HasValue && service == null)
        {
            throw new Exception(
                "Không tìm thấy dịch vụ khám đang hoạt động.");
        }

        if (service != null && service.DepartmentId != dto.DepartmentId)
        {
            throw new Exception(
                "Dịch vụ không thuộc khoa đã chọn.");
        }

        if (service != null && service.DepartmentId !=
            slot.Schedule.Doctor.DepartmentId)
        {
            throw new Exception(
                "Dịch vụ không phù hợp với bác sĩ.");
        }

        if (!slot.Schedule.Doctor.IsActive)
        {
            throw new Exception(
                "Bác sĩ hiện không hoạt động.");
        }

        // -----------------------------------------------------
        // 9. Kiểm tra bệnh nhân đã đặt slot này chưa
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

        var dayStart = slot.SlotDate.Date;
        var dayEnd = dayStart.AddDays(1);
        var doctorHasOverlappingAppointment = await _context.Appointments
            .AnyAsync(x =>
                x.DoctorId == dto.DoctorId &&
                x.SlotId != slot.SlotId &&
                x.AppointmentDate >= dayStart &&
                x.AppointmentDate < dayEnd &&
                x.Status != "Cancelled" &&
                x.Slot.StartTime < slot.EndTime &&
                x.Slot.EndTime > slot.StartTime);
        if (doctorHasOverlappingAppointment)
        {
            throw new InvalidOperationException(
                "Bác sĩ đã có lịch hẹn trong khung giờ này.");
        }

        // -----------------------------------------------------
        // 10. Tạo mã Appointment
        // -----------------------------------------------------
        var appointmentCode =
            $"APT{DateTime.Now:yyyyMMddHHmmssfff}";

        // -----------------------------------------------------
        // 11. Tạo Appointment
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
        // 12. Tăng BookedCount
        // -----------------------------------------------------
        slot.BookedCount++;

        // Nếu đã đủ người
        if (slot.BookedCount >= slot.MaxPatients)
        {
            slot.Status = "Full";
        }

        await _context.SaveChangesAsync();
        if (transaction != null)
        {
            await transaction.CommitAsync();
        }

        await _notifications.TryNotifyPatientAsync(
            _context,
            appointment.PatientId,
            "Đặt lịch khám thành công",
            $"Lịch khám {appointment.AppointmentCode} ngày {appointment.AppointmentDate:dd/MM/yyyy} đang chờ bác sĩ xác nhận.",
            "APPOINTMENT",
            appointment.AppointmentId);
        await _notifications.TryNotifyDoctorAsync(
            _context,
            appointment.DoctorId,
            "Có lịch hẹn mới",
            $"Lịch hẹn {appointment.AppointmentCode} ngày {appointment.AppointmentDate:dd/MM/yyyy} cần xác nhận.",
            "APPOINTMENT",
            appointment.AppointmentId);

        return MapToAppointmentDto(
            appointment,
            slot);
    }

    public async Task<AppointmentDto?> CreateAutoAppointmentAsync(
        int userId,
        CreateAutoAppointmentDto dto)
    {
        await using var transaction =
            await _context.Database.BeginTransactionAsync(IsolationLevel.Serializable);

        if (dto.SlotDate.Date < DateTime.Today ||
            (dto.SlotDate.Date == DateTime.Today &&
             dto.StartTime <= DateTime.Now.TimeOfDay))
        {
            throw new InvalidOperationException("Không thể đặt lịch ở thời gian đã qua.");
        }

        if (!await _context.Departments.AnyAsync(x =>
                x.DepartmentId == dto.DepartmentId &&
                x.IsActive))
        {
            throw new InvalidOperationException("Khoa không tồn tại hoặc đã ngừng hoạt động.");
        }

        if (dto.ServiceId.HasValue &&
            !await _context.Services.AnyAsync(x =>
                x.ServiceId == dto.ServiceId.Value &&
                x.DepartmentId == dto.DepartmentId &&
                x.IsActive))
        {
            throw new InvalidOperationException("Dịch vụ không thuộc khoa đã chọn hoặc đã ngừng hoạt động.");
        }

        await _slotGenerationService.EnsureRollingWindowAsync();

        var candidates = await _context.AppointmentSlots
            .Include(x => x.Schedule)
                .ThenInclude(x => x.Doctor)
            .Where(x =>
                x.Schedule.Doctor.DepartmentId == dto.DepartmentId &&
                x.Schedule.Doctor.IsActive &&
                x.Schedule.IsActive &&
                x.Schedule.Status == "Approved" &&
                x.SlotDate == dto.SlotDate.Date &&
                x.StartTime == dto.StartTime &&
                x.Status == "Available" &&
                x.BookedCount < x.MaxPatients)
            .OrderBy(x => x.Schedule.DoctorId)
            .ToListAsync();

        if (candidates.Count == 0)
        {
            throw new InvalidOperationException("Khung giờ vừa chọn không còn chỗ. Vui lòng chọn giờ khác.");
        }

        var patientId = await _context.Patients
            .Where(x => x.UserId == userId)
            .Select(x => (int?)x.PatientId)
            .FirstOrDefaultAsync();
        if (patientId == null)
        {
            return null;
        }

        var candidateSlotIds = candidates.Select(x => x.SlotId).ToList();
        var patientBookedSlotIds = await _context.Appointments
            .Where(x =>
                x.PatientId == patientId.Value &&
                x.Status != "Cancelled" &&
                candidateSlotIds.Contains(x.SlotId))
            .Select(x => x.SlotId)
            .ToListAsync();

        candidates = candidates
            .Where(x => !patientBookedSlotIds.Contains(x.SlotId))
            .ToList();

        if (candidates.Count == 0)
        {
            throw new InvalidOperationException("Bạn đã có lịch khám trong khung giờ này.");
        }

        var doctorIds = candidates.Select(x => x.Schedule.DoctorId).Distinct().ToList();
        var dayStart = dto.SlotDate.Date;
        var dayEnd = dayStart.AddDays(1);
        var existingDoctorAppointments = await _context.Appointments
            .Where(x =>
                doctorIds.Contains(x.DoctorId) &&
                x.AppointmentDate >= dayStart &&
                x.AppointmentDate < dayEnd &&
                x.Status != "Cancelled")
            .Select(x => new
            {
                x.DoctorId,
                x.SlotId,
                x.Slot.StartTime,
                x.Slot.EndTime
            })
            .ToListAsync();

        candidates = candidates
            .Where(candidate => !existingDoctorAppointments.Any(appointment =>
                appointment.DoctorId == candidate.Schedule.DoctorId &&
                appointment.SlotId != candidate.SlotId &&
                appointment.StartTime < candidate.EndTime &&
                appointment.EndTime > candidate.StartTime))
            .ToList();

        if (candidates.Count == 0)
        {
            throw new InvalidOperationException("Bác sĩ đã có lịch hẹn trong khung giờ này.");
        }

        doctorIds = candidates.Select(x => x.Schedule.DoctorId).Distinct().ToList();
        var dailyAppointmentCounts = await _context.Appointments
            .Where(x =>
                doctorIds.Contains(x.DoctorId) &&
                x.AppointmentDate == dto.SlotDate.Date &&
                x.Status != "Cancelled")
            .GroupBy(x => x.DoctorId)
            .Select(group => new { DoctorId = group.Key, Count = group.Count() })
            .ToDictionaryAsync(x => x.DoctorId, x => x.Count);

        var selectedSlot = candidates
            .OrderBy(x => dailyAppointmentCounts.GetValueOrDefault(x.Schedule.DoctorId))
            .ThenBy(x => x.Schedule.DoctorId)
            .First();

        var appointment = await CreateAppointmentAsync(userId, new CreateAppointmentDto
        {
            DoctorId = selectedSlot.Schedule.DoctorId,
            DepartmentId = dto.DepartmentId,
            ServiceId = dto.ServiceId,
            SlotId = selectedSlot.SlotId,
            Reason = dto.Reason.Trim(),
            Note = dto.Note?.Trim()
        });

        await transaction.CommitAsync();
        return appointment;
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
                .ThenInclude(x => x.Schedule)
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
        var slotWasFull = appointment.Slot.Status == "Full";
        if (appointment.Slot.BookedCount > 0)
        {
            appointment.Slot.BookedCount--;
        }

        if (slotWasFull && appointment.Slot.BookedCount < appointment.Slot.MaxPatients)
        {
            appointment.Slot.Status =
                appointment.Slot.Schedule.IsActive &&
                appointment.Slot.Schedule.Status == "Approved"
                    ? "Available"
                    : "Unavailable";
        }

        await _context.SaveChangesAsync();

        await _notifications.TryNotifyDoctorAsync(
            _context,
            appointment.DoctorId,
            "Lịch hẹn đã bị huỷ",
            $"Bệnh nhân đã huỷ lịch hẹn {appointment.AppointmentCode}.",
            "APPOINTMENT",
            appointment.AppointmentId);

        return true;
    }

    // =========================================================
    // CONFIRM APPOINTMENT (bác sĩ phụ trách hoặc admin)
    // =========================================================
    public async Task<bool> ConfirmAppointmentAsync(
        int userId,
        bool isStaff,
        int appointmentId)
    {
        var doctorId = await _context.Doctors
            .Where(x => x.UserId == userId && x.IsActive)
            .Select(x => (int?)x.DoctorId)
            .FirstOrDefaultAsync();

        if (doctorId == null && !isStaff)
        {
            return false;
        }

        var appointment = await _context.Appointments
            .FirstOrDefaultAsync(x =>
                x.AppointmentId == appointmentId &&
                (isStaff || x.DoctorId == doctorId));

        if (appointment == null)
        {
            return false;
        }

        if (appointment.Status != "Pending")
        {
            throw new InvalidOperationException(
                "Chỉ lịch đang chờ xác nhận mới được xác nhận.");
        }

        appointment.Status = "Confirmed";
        await _context.SaveChangesAsync();

        await _notifications.TryNotifyPatientAsync(
            _context,
            appointment.PatientId,
            "Lịch khám đã được xác nhận",
            $"Lịch khám {appointment.AppointmentCode} ngày {appointment.AppointmentDate:dd/MM/yyyy} đã được bác sĩ xác nhận. Hãy tạo mã QR khi đến khám.",
            "APPOINTMENT",
            appointment.AppointmentId);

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