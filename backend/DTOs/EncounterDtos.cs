using System.ComponentModel.DataAnnotations;

namespace backend.DTOs;

public class EncounterQrDto
{
    public int EncounterId { get; set; }
    public int AppointmentId { get; set; }
    public string AppointmentCode { get; set; } = string.Empty;
    public string QrToken { get; set; } = string.Empty;
    public DateTime ExpiresAt { get; set; }
}

public class ResolveEncounterQrDto
{
    public int EncounterId { get; set; }
    public int AppointmentId { get; set; }
    public string AppointmentCode { get; set; } = string.Empty;
    public int PatientId { get; set; }
    public string PatientName { get; set; } = string.Empty;
    public int DoctorId { get; set; }
    public string DoctorName { get; set; } = string.Empty;
    public string DepartmentName { get; set; } = string.Empty;
    public string EncounterStatus { get; set; } = string.Empty;
}

public class ResolveEncounterQrRequest
{
    public string Token { get; set; } = string.Empty;
}

/// <summary>Information about an encounter referral between hospital departments.</summary>
public sealed record EncounterReferralResponse(
    int EncounterReferralId,
    int FromDepartmentId,
    string FromDepartmentName,
    int ToDepartmentId,
    string ToDepartmentName,
    int FromDoctorId,
    string FromDoctorName,
    int ToDoctorId,
    string ToDoctorName,
    int CreatedByUserId,
    string Reason,
    DateTimeOffset CreatedAt);

/// <summary>Encounter details visible to its patient or assigned doctor.</summary>
public sealed record EncounterDetailsResponse(
    int EncounterId,
    int AppointmentId,
    string AppointmentCode,
    int PatientId,
    string PatientName,
    int DoctorId,
    string DoctorName,
    int DepartmentId,
    string DepartmentName,
    string Status,
    DateTimeOffset? CheckedInAt,
    DateTimeOffset? ClosedAt,
    IReadOnlyList<EncounterReferralResponse> Referrals);

/// <summary>Request to transfer an open encounter to another department and doctor.</summary>
public sealed record CreateEncounterReferralRequest
{
    [Range(1, int.MaxValue)]
    public required int ToDepartmentId { get; init; }

    [Range(1, int.MaxValue)]
    public required int ToDoctorId { get; init; }

    [Required, StringLength(1000, MinimumLength = 5)]
    public required string Reason { get; init; }
}
