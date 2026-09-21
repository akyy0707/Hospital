namespace backend.DTOs.Patient;

public class UpdatePatientProfileDto
{
    public string FullName { get; set; } = string.Empty;

    public string? Phone { get; set; }

    public string? AvatarUrl { get; set; }

    public string? Gender { get; set; }

    public DateTime? DateOfBirth { get; set; }

    public string? Address { get; set; }

    public string? CCCD { get; set; }

    public string? EmergencyContact { get; set; }

    public string? EmergencyPhone { get; set; }

    public string? InsuranceNumber { get; set; }

    public string? BloodType { get; set; }
}