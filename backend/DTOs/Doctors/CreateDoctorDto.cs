using System.ComponentModel.DataAnnotations;

namespace backend.DTOs.Doctors;

public class CreateDoctorDto
{
    [Required]
    public int UserId { get; set; }

    [Required]
    public int DepartmentId { get; set; }

    [Required]
    [StringLength(50)]
    public string DoctorCode { get; set; } = string.Empty;

    [StringLength(100)]
    public string? Degree { get; set; }

    [StringLength(100)]
    public string? Position { get; set; }

    [StringLength(200)]
    public string? Specialization { get; set; }

    [Range(0, 100)]
    public int? ExperienceYears { get; set; }

    public string? Introduction { get; set; }

    [Range(0, double.MaxValue)]
    public decimal? ConsultationFee { get; set; }

    public bool IsActive { get; set; } = true;
}