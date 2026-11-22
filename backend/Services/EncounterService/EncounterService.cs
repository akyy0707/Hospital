using System.Security.Cryptography;
using System.Text;
using System.Data;
using backend.Data;
using backend.DTOs;
using backend.Models;
using Microsoft.EntityFrameworkCore;

namespace backend.Services.EncounterService;

public class EncounterService : IEncounterService
{
    private readonly HospitalDbContext _context;

    public EncounterService(HospitalDbContext context)
    {
        _context = context;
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
            .FirstOrDefaultAsync(x => x.UserId == userId);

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

    private static string HashToken(string token)
    {
        var bytes = SHA256.HashData(Encoding.UTF8.GetBytes(token));
        return Convert.ToHexString(bytes).ToLowerInvariant();
    }
}
