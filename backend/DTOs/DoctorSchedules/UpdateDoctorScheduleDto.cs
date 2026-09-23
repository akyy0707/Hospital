using System.ComponentModel.DataAnnotations;

namespace backend.DTOs.DoctorSchedules;

public class UpdateDoctorScheduleDto
{
    [Range(0, 6)]
    public byte DayOfWeek { get; set; }

    [Required]
    public TimeSpan StartTime { get; set; }

    [Required]
    public TimeSpan EndTime { get; set; }

    [StringLength(50)]
    public string? Session { get; set; }

    [Range(1, 1000)]
    public int MaxPatients { get; set; }

    public bool IsActive { get; set; }
}