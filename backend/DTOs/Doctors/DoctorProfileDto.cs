namespace backend.DTOs.Doctors;

public class DoctorProfileDto
{
    public int DoctorId { get; set; }

    public int DepartmentId { get; set; }

    public string DepartmentName { get; set; } = string.Empty;

    public string DoctorCode { get; set; } = string.Empty;

    public string FullName { get; set; } = string.Empty;

    public string Email { get; set; } = string.Empty;

    public string? Phone { get; set; }

    public string? Degree { get; set; }

    public string? Position { get; set; }

    public string? Specialization { get; set; }

    public int? ExperienceYears { get; set; }

    public string? Introduction { get; set; }

    public decimal? ConsultationFee { get; set; }

    public bool IsActive { get; set; }
}