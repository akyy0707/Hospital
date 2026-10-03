using System.ComponentModel.DataAnnotations;

namespace backend.DTOs.Doctors;

public class UpdateDoctorProfileDto
{
    [Required]
    [StringLength(150)]
    public string FullName { get; set; } = string.Empty;

    [StringLength(20)]
    public string? Phone { get; set; }

    [StringLength(100)]
    public string? Degree { get; set; }

    [StringLength(100)]
    public string? Position { get; set; }

    [StringLength(150)]
    public string? Specialization { get; set; }

    [Range(0, 80)]
    public int ExperienceYears { get; set; }

    [StringLength(2000)]
    public string? Introduction { get; set; }
}