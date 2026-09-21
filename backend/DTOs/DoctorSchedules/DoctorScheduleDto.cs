namespace backend.DTOs.DoctorSchedules;

public class DoctorScheduleDto
{
    public int ScheduleId { get; set; }

    public int DoctorId { get; set; }

    public byte DayOfWeek { get; set; }

    public TimeSpan StartTime { get; set; }

    public TimeSpan EndTime { get; set; }

    public string? Session { get; set; }

    public int MaxPatients { get; set; }

    public bool IsActive { get; set; }
}