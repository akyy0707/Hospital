namespace backend.DTOs.Doctors;

public class DoctorDto
{
    public int DoctorId { get; set; }

    public int UserId { get; set; }

    public string FullName { get; set; } = string.Empty;

    public int DepartmentId { get; set; }

    public string DoctorCode { get; set; } = string.Empty;

    public string? Degree { get; set; }

    public string? Position { get; set; }

    public string? Specialization { get; set; }

    public int? ExperienceYears { get; set; }

    public string? Introduction { get; set; }

    public decimal? ConsultationFee { get; set; }

    public bool IsActive { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime? UpdatedAt { get; set; }

    public string DepartmentName { get; set; } = string.Empty;
}