using System.ComponentModel.DataAnnotations;

namespace backend.DTOs.DoctorSchedules;

public class CreateDoctorScheduleDto
{
    [Required]
    public int DoctorId { get; set; }

    [Range(0, 6)]
    public byte DayOfWeek { get; set; }

    [Required]
    public TimeSpan StartTime { get; set; }

    [Required]
    public TimeSpan EndTime { get; set; }

    [Range(1, 480)]
    public int DurationMinutes { get; set; } = 30;

    [StringLength(50)]
    public string? Session { get; set; }

    [Range(1, 1000)]
    public int MaxPatients { get; set; } = 20;

    public bool IsActive { get; set; } = true;
}