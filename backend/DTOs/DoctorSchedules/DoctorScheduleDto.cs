namespace backend.DTOs.DoctorSchedules;

public class DoctorScheduleDto
{
    public int ScheduleId { get; set; }

    public int DoctorId { get; set; }

    public byte DayOfWeek { get; set; }

    public TimeSpan StartTime { get; set; }

    public TimeSpan EndTime { get; set; }

    public int DurationMinutes { get; set; }

    public string? Session { get; set; }

    public int MaxPatients { get; set; }

    public bool IsActive { get; set; }

    public string Status { get; set; } = "Approved";

    public string? RejectionReason { get; set; }

    public string DoctorName { get; set; } = string.Empty;

    public string DoctorCode { get; set; } = string.Empty;

    public int DepartmentId { get; set; }

    public string DepartmentName { get; set; } = string.Empty;
}