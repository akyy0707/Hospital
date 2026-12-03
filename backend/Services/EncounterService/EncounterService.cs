using System.Security.Cryptography;
using System.Text;
using System.Data;
using backend.Data;
using backend.DTOs;
using backend.Models;
using backend.Services.Notification;
using Microsoft.EntityFrameworkCore;

namespace backend.Services.EncounterService;

public class EncounterService : IEncounterService
{
    private readonly HospitalDbContext _context;

    private readonly INotificationService _notifications;

    public EncounterService(HospitalDbContext context, INotificationService notifications)
    {
        _context = context;
        _notifications = notifications;
    }

    public async Task<EncounterQrDto?> IssueQrAsync(int userId, int appointmentId)
    {
        var patient = await _context.Patients
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.UserId == userId);

        if (patient == null)
        {
            return null;
        }

        var appointment = await _context.Appointments
            .FirstOrDefaultAsync(x =>
                x.AppointmentId == appointmentId &&
                x.PatientId == patient.PatientId &&
                x.Status != "Cancelled");

        if (appointment == null)
        {
            return null;
        }

        if (appointment.Status is not ("Pending" or "Confirmed"))
        {
            throw new InvalidOperationException(
                "Chỉ có thể tạo mã QR cho lịch đang chờ hoặc đã xác nhận.");
        }

        var encounter = await _context.Encounters
            .Include(x => x.QrTokens)
            .FirstOrDefaultAsync(x => x.AppointmentId == appointmentId);

        if (encounter == null)
        {
            encounter = new Encounter
            {
                PatientId = appointment.PatientId,
                AppointmentId = appointment.AppointmentId,
                DoctorId = appointment.DoctorId,
                DepartmentId = appointment.DepartmentId,
                Status = "Open"
            };
            _context.Encounters.Add(encounter);
            await _context.SaveChangesAsync();
        }

        var now = DateTime.UtcNow;
        var activeToken = encounter.QrTokens
            .Where(x => x.RevokedAt == null &&
                        x.ConsumedAt == null &&
                        x.ExpiresAt > now)
            .OrderByDescending(x => x.IssuedAt)
            .ToList();

        foreach (var tokenToRevoke in activeToken)
        {
            tokenToRevoke.RevokedAt = now;
        }

        var token = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32))
            .TrimEnd('=')
            .Replace('+', '-')
            .Replace('/', '_');

        var qrToken = new EncounterQrToken
        {
            EncounterId = encounter.EncounterId,
            IssuedByUserId = userId,
            TokenHash = HashToken(token),
            IssuedAt = now,
            ExpiresAt = now.AddHours(24)
        };

        _context.EncounterQrTokens.Add(qrToken);
        await _context.SaveChangesAsync();

        return new EncounterQrDto
        {
            EncounterId = encounter.EncounterId,
            AppointmentId = appointment.AppointmentId,
            AppointmentCode = appointment.AppointmentCode,
            QrToken = token,
            ExpiresAt = qrToken.ExpiresAt
        };
    }

    public async Task<ResolveEncounterQrDto?> ResolveQrAsync(int userId, string token)
    {
        if (string.IsNullOrWhiteSpace(token))
        {
            return null;
        }

        var doctor = await _context.Doctors
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.UserId == userId && x.IsActive);

        if (doctor == null)
        {
            return null;
        }

        await using var transaction =
            await _context.Database.BeginTransactionAsync(IsolationLevel.Serializable);

        var hash = HashToken(token.Trim());
        var qrToken = await _context.EncounterQrTokens
            .Include(x => x.Encounter)
                .ThenInclude(x => x.Appointment)
            .Include(x => x.Encounter)
                .ThenInclude(x => x.Patient)
                    .ThenInclude(x => x.User)
            .Include(x => x.Encounter)
                .ThenInclude(x => x.Doctor)
                    .ThenInclude(x => x.User)
            .Include(x => x.Encounter)
                .ThenInclude(x => x.Department)
            .FirstOrDefaultAsync(x =>
                x.TokenHash == hash &&
                x.RevokedAt == null &&
                x.ConsumedAt == null &&
                x.ExpiresAt > DateTime.UtcNow);

        if (qrToken == null)
        {
            return null;
        }

        var encounter = qrToken.Encounter;
        if (encounter.Status != "Open" ||
            encounter.DoctorId != doctor.DoctorId ||
            encounter.Appointment.Status is not ("Pending" or "Confirmed"))
        {
            return null;
        }

        var checkedInAt = DateTime.UtcNow;
        qrToken.ConsumedAt = checkedInAt;
        encounter.Appointment.Status = "CheckedIn";
        encounter.CheckedInAt = checkedInAt;
        _context.EncounterAccessLogs.Add(new EncounterAccessLog
        {
            EncounterId = encounter.EncounterId,
            UserId = userId,
            EncounterQrTokenId = qrToken.EncounterQrTokenId,
            Action = "QrResolved"
        });
        await _context.SaveChangesAsync();
        await transaction.CommitAsync();

        return new ResolveEncounterQrDto
        {
            EncounterId = encounter.EncounterId,
            AppointmentId = encounter.AppointmentId,
            AppointmentCode = encounter.Appointment.AppointmentCode,
            PatientId = encounter.PatientId,
            PatientName = encounter.Patient.User.FullName,
            DoctorId = doctor.DoctorId,
            DoctorName = encounter.Doctor.User.FullName,
            DepartmentName = encounter.Department.DepartmentName,
            EncounterStatus = encounter.Status
        };
    }

    public async Task<EncounterDetailsResponse?> GetByIdAsync(int userId, int encounterId)
    {
        var doctorId = await _context.Doctors
            .AsNoTracking()
            .Where(x => x.UserId == userId && x.IsActive)
            .Select(x => (int?)x.DoctorId)
            .FirstOrDefaultAsync();
        var patientId = await _context.Patients
            .AsNoTracking()
            .Where(x => x.UserId == userId)
            .Select(x => (int?)x.PatientId)
            .FirstOrDefaultAsync();

        if (doctorId == null && patientId == null)
        {
            return null;
        }

        var encounter = await _context.Encounters
            .Include(x => x.Appointment)
            .Include(x => x.Patient)
                .ThenInclude(x => x.User)
            .Include(x => x.Doctor)
                .ThenInclude(x => x.User)
            .Include(x => x.Department)
            .Include(x => x.Referrals)
                .ThenInclude(x => x.FromDepartment)
            .Include(x => x.Referrals)
                .ThenInclude(x => x.ToDepartment)
            .Include(x => x.Referrals)
                .ThenInclude(x => x.FromDoctor)
                    .ThenInclude(x => x.User)
            .Include(x => x.Referrals)
                .ThenInclude(x => x.ToDoctor)
                    .ThenInclude(x => x.User)
            .FirstOrDefaultAsync(x =>
                x.EncounterId == encounterId &&
                ((doctorId != null && x.DoctorId == doctorId) ||
                 (patientId != null && x.PatientId == patientId)));

        if (encounter == null)
        {
            return null;
        }

        _context.EncounterAccessLogs.Add(new EncounterAccessLog
        {
            EncounterId = encounter.EncounterId,
            UserId = userId,
            Action = "Viewed"
        });
        await _context.SaveChangesAsync();

        return ToDetailsResponse(encounter);
    }

    public async Task<IReadOnlyList<EncounterDetailsResponse>> GetMyOpenAsync(int userId)
    {
        var doctorId = await _context.Doctors
            .AsNoTracking()
            .Where(x => x.UserId == userId && x.IsActive)
            .Select(x => (int?)x.DoctorId)
            .FirstOrDefaultAsync();

        if (doctorId == null)
        {
            return [];
        }

        var encounters = await _context.Encounters
            .Include(x => x.Appointment)
            .Include(x => x.Patient)
                .ThenInclude(x => x.User)
            .Include(x => x.Doctor)
                .ThenInclude(x => x.User)
            .Include(x => x.Department)
            .Include(x => x.Referrals)
                .ThenInclude(x => x.FromDepartment)
            .Include(x => x.Referrals)
                .ThenInclude(x => x.ToDepartment)
            .Include(x => x.Referrals)
                .ThenInclude(x => x.FromDoctor)
                    .ThenInclude(x => x.User)
            .Include(x => x.Referrals)
                .ThenInclude(x => x.ToDoctor)
                    .ThenInclude(x => x.User)
            .Where(x =>
                x.DoctorId == doctorId &&
                x.Status == "Open" &&
                x.Appointment.Status == "CheckedIn")
            .OrderBy(x => x.CheckedInAt)
            .ToListAsync();

        _context.EncounterAccessLogs.AddRange(encounters.Select(x => new EncounterAccessLog
        {
            EncounterId = x.EncounterId,
            UserId = userId,
            Action = "Listed"
        }));
        await _context.SaveChangesAsync();

        return encounters.Select(ToDetailsResponse).ToList();
    }

    /// <summary>Lễ tân/admin check-in bệnh nhân tại quầy (không cần QR).</summary>
    public async Task<EncounterDetailsResponse?> CheckInByStaffAsync(int userId, int appointmentId)
    {
        await using var transaction =
            await _context.Database.BeginTransactionAsync(IsolationLevel.Serializable);

        var appointment = await _context.Appointments
            .Include(x => x.Encounter)
            .Include(x => x.Patient)
            .FirstOrDefaultAsync(x => x.AppointmentId == appointmentId);
        if (appointment == null)
        {
            return null;
        }

        if (appointment.Status is not ("Pending" or "Confirmed"))
        {
            throw new InvalidOperationException(
                "Chỉ check-in được lịch đang chờ hoặc đã xác nhận.");
        }

        if (appointment.AppointmentDate.Date != DateTime.Now.Date)
        {
            throw new InvalidOperationException(
                "Chỉ check-in được trong đúng ngày hẹn.");
        }

        var now = DateTime.UtcNow;
        var encounter = appointment.Encounter;
        if (encounter == null)
        {
            encounter = new Encounter
            {
                PatientId = appointment.PatientId,
                AppointmentId = appointment.AppointmentId,
                DoctorId = appointment.DoctorId,
                DepartmentId = appointment.DepartmentId,
                Status = "Open"
            };
            _context.Encounters.Add(encounter);
            await _context.SaveChangesAsync();
        }

        var activeTokens = await _context.EncounterQrTokens
            .Where(x => x.EncounterId == encounter.EncounterId &&
                        x.RevokedAt == null &&
                        x.ConsumedAt == null)
            .ToListAsync();
        foreach (var token in activeTokens)
        {
            token.RevokedAt = now;
        }

        encounter.CheckedInAt = now;
        appointment.Status = "CheckedIn";

        _context.EncounterAccessLogs.Add(new EncounterAccessLog
        {
            EncounterId = encounter.EncounterId,
            UserId = userId,
            Action = "StaffCheckIn"
        });

        await _context.SaveChangesAsync();
        await transaction.CommitAsync();

        await _notifications.TryNotifyDoctorAsync(
            _context,
            appointment.DoctorId,
            "Bệnh nhân đã check-in",
            $"Bệnh nhân của lịch hẹn {appointment.AppointmentCode} đã check-in tại quầy.",
            "APPOINTMENT",
            appointment.AppointmentId);

        return await LoadDetailsAsync(encounter.EncounterId);
    }

    /// <summary>Hàng đợi toàn viện: mọi lượt khám đã check-in và đang mở.</summary>
    public async Task<IReadOnlyList<EncounterDetailsResponse>> GetQueueAsync()
    {
        var encounters = await EncounterDetailsQuery()
            .Where(x => x.Status == "Open" && x.Appointment.Status == "CheckedIn")
            .OrderBy(x => x.CheckedInAt)
            .ToListAsync();
        return encounters.Select(ToDetailsResponse).ToList();
    }

    private async Task<EncounterDetailsResponse?> LoadDetailsAsync(int encounterId)
    {
        var encounter = await EncounterDetailsQuery()
            .FirstOrDefaultAsync(x => x.EncounterId == encounterId);
        return encounter == null ? null : ToDetailsResponse(encounter);
    }

    private IQueryable<Encounter> EncounterDetailsQuery() =>
        _context.Encounters
            .Include(x => x.Appointment)
            .Include(x => x.Patient).ThenInclude(x => x.User)
            .Include(x => x.Doctor).ThenInclude(x => x.User)
            .Include(x => x.Department)
            .Include(x => x.Referrals).ThenInclude(x => x.FromDepartment)
            .Include(x => x.Referrals).ThenInclude(x => x.ToDepartment)
            .Include(x => x.Referrals).ThenInclude(x => x.FromDoctor).ThenInclude(x => x.User)
            .Include(x => x.Referrals).ThenInclude(x => x.ToDoctor).ThenInclude(x => x.User);
    public async Task<EncounterDetailsResponse?> CloseAsync(int userId, int encounterId)
    {
        var doctor = await _context.Doctors
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.UserId == userId && x.IsActive);
        if (doctor == null)
        {
            throw new UnauthorizedAccessException("Chỉ bác sĩ mới có thể kết thúc lượt khám.");
        }

        await using var transaction =
            await _context.Database.BeginTransactionAsync(IsolationLevel.Serializable);

        var encounter = await _context.Encounters
            .Include(x => x.Appointment)
            .FirstOrDefaultAsync(x => x.EncounterId == encounterId);
        if (encounter == null)
        {
            throw new KeyNotFoundException("Không tìm thấy lượt khám.");
        }

        if (encounter.DoctorId != doctor.DoctorId)
        {
            throw new UnauthorizedAccessException("Lượt khám không thuộc phạm vi của bác sĩ.");
        }

        if (encounter.Status != "Open" || encounter.Appointment.Status != "CheckedIn")
        {
            throw new InvalidOperationException("Chỉ có thể kết thúc lượt khám đang mở và đã check-in.");
        }

        var hasOpenOrders = await _context.ServiceOrderItems.AnyAsync(x =>
            x.ServiceOrder.EncounterId == encounterId &&
            (x.Status == "Pending" || x.Status == "InProgress"));
        if (hasOpenOrders)
        {
            throw new InvalidOperationException(
                "Còn chỉ định cận lâm sàng chưa có kết quả. Hãy hoàn tất hoặc huỷ trước khi kết thúc lượt khám.");
        }

        var record = await _context.MedicalRecords.FirstOrDefaultAsync(x =>
            x.AppointmentId == encounter.AppointmentId);
        if (record == null)
        {
            throw new InvalidOperationException("Cần lập bệnh án trước khi kết thúc lượt khám.");
        }

        var now = DateTime.UtcNow;
        encounter.Status = "Closed";
        encounter.ClosedAt = now;
        encounter.Appointment.Status = "Completed";
        record.Status = "Signed";
        record.SignedAt = now;

        _context.EncounterAccessLogs.Add(new EncounterAccessLog
        {
            EncounterId = encounter.EncounterId,
            UserId = userId,
            Action = "Closed"
        });

        await _context.SaveChangesAsync();
        await transaction.CommitAsync();

        await _notifications.TryNotifyPatientAsync(
            _context,
            encounter.PatientId,
            "Buổi khám đã hoàn tất",
            $"Lượt khám {encounter.Appointment.AppointmentCode} đã kết thúc. Mời bạn đến quầy thu ngân thanh toán (mở mục Hóa đơn để lấy mã thanh toán), sau đó nhận thuốc tại nhà thuốc nếu có đơn.",
            "APPOINTMENT",
            encounter.AppointmentId);

        return await GetByIdAsync(userId, encounterId);
    }
    public async Task<EncounterReferralResponse?> CreateReferralAsync(
        int userId,
        int encounterId,
        CreateEncounterReferralRequest request)
    {
        var doctor = await _context.Doctors
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.UserId == userId && x.IsActive);

        if (doctor == null)
        {
            throw new UnauthorizedAccessException("Chỉ bác sĩ mới có thể chuyển khoa lượt khám.");
        }

        await using var transaction =
            await _context.Database.BeginTransactionAsync(IsolationLevel.Serializable);

        var encounter = await _context.Encounters
            .Include(x => x.Appointment)
            .FirstOrDefaultAsync(x => x.EncounterId == encounterId);

        if (encounter == null)
        {
            throw new KeyNotFoundException("Không tìm thấy lượt khám.");
        }

        if (encounter.DoctorId != doctor.DoctorId)
        {
            throw new UnauthorizedAccessException("Lượt khám không thuộc phạm vi của bác sĩ.");
        }

        if (encounter.Status != "Open" || encounter.Appointment.Status != "CheckedIn")
        {
            throw new InvalidOperationException("Chỉ có thể chuyển khoa lượt khám đang mở và đã check-in.");
        }

        if (encounter.DepartmentId == request.ToDepartmentId)
        {
            throw new InvalidOperationException("Khoa nhận phải khác khoa hiện tại.");
        }

        var reason = request.Reason.Trim();
        if (reason.Length < 5)
        {
            throw new ArgumentException("Lý do chuyển khoa phải có ít nhất 5 ký tự.");
        }

        var target = await _context.Doctors
            .Include(x => x.User)
            .Include(x => x.Department)
            .FirstOrDefaultAsync(x =>
                x.DoctorId == request.ToDoctorId &&
                x.DepartmentId == request.ToDepartmentId &&
                x.IsActive &&
                x.Department.IsActive);

        if (target == null)
        {
            throw new InvalidOperationException(
                "Bác sĩ nhận phải đang hoạt động và thuộc khoa nhận đang hoạt động.");
        }

        var source = await _context.Doctors
            .Include(x => x.User)
            .FirstAsync(x => x.DoctorId == encounter.DoctorId);
        var sourceDepartment = await _context.Departments
            .FirstAsync(x => x.DepartmentId == encounter.DepartmentId);
        var referral = new EncounterReferral
        {
            EncounterId = encounter.EncounterId,
            FromDepartmentId = encounter.DepartmentId,
            ToDepartmentId = target.DepartmentId,
            FromDoctorId = encounter.DoctorId,
            ToDoctorId = target.DoctorId,
            CreatedByUserId = userId,
            Reason = reason,
            CreatedAt = DateTime.UtcNow,
            Encounter = encounter,
            FromDepartment = sourceDepartment,
            ToDepartment = target.Department
        };

        _context.EncounterReferrals.Add(referral);
        encounter.DepartmentId = target.DepartmentId;
        encounter.Department = target.Department;
        encounter.DoctorId = target.DoctorId;
        encounter.Doctor = target;
        _context.EncounterAccessLogs.Add(new EncounterAccessLog
        {
            EncounterId = encounter.EncounterId,
            UserId = userId,
            Action = "Referred"
        });

        await _context.SaveChangesAsync();
        await transaction.CommitAsync();

        return new EncounterReferralResponse(
            referral.EncounterReferralId,
            referral.FromDepartmentId,
            sourceDepartment.DepartmentName,
            referral.ToDepartmentId,
            target.Department.DepartmentName,
            referral.FromDoctorId,
            source.User.FullName,
            referral.ToDoctorId,
            target.User.FullName,
            referral.CreatedByUserId,
            referral.Reason,
            ToUtcOffset(referral.CreatedAt)!.Value);
    }

    private static DateTimeOffset? ToUtcOffset(DateTime? value)
    {
        return value is null
            ? null
            : new DateTimeOffset(DateTime.SpecifyKind(value.Value, DateTimeKind.Utc));
    }

    private static EncounterDetailsResponse ToDetailsResponse(Encounter encounter)
    {
        return new EncounterDetailsResponse(
            encounter.EncounterId,
            encounter.AppointmentId,
            encounter.Appointment.AppointmentCode,
            encounter.PatientId,
            encounter.Patient.User.FullName,
            encounter.DoctorId,
            encounter.Doctor.User.FullName,
            encounter.DepartmentId,
            encounter.Department.DepartmentName,
            encounter.Status,
            ToUtcOffset(encounter.CheckedInAt),
            ToUtcOffset(encounter.ClosedAt),
            encounter.Referrals
                .OrderBy(x => x.CreatedAt)
                .Select(x => new EncounterReferralResponse(
                    x.EncounterReferralId,
                    x.FromDepartmentId,
                    x.FromDepartment.DepartmentName,
                    x.ToDepartmentId,
                    x.ToDepartment.DepartmentName,
                    x.FromDoctorId,
                    x.FromDoctor.User.FullName,
                    x.ToDoctorId,
                    x.ToDoctor.User.FullName,
                    x.CreatedByUserId,
                    x.Reason,
                    ToUtcOffset(x.CreatedAt)!.Value))
                .ToList());
    }

    private static string HashToken(string token)
    {
        var bytes = SHA256.HashData(Encoding.UTF8.GetBytes(token));
        return Convert.ToHexString(bytes).ToLowerInvariant();
    }
}
