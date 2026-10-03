using System.ComponentModel.DataAnnotations;

namespace backend.DTOs.DoctorSchedules;

public class RejectDoctorScheduleDto
{
    [Required]
    [StringLength(500, MinimumLength = 1)]
    public string Reason { get; set; } = string.Empty;
}