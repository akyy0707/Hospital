namespace backend.Models;

public class DoctorSchedule
{
    public int ScheduleId { get; set; }

    public int DoctorId { get; set; }

    public byte DayOfWeek { get; set; }

    public TimeSpan StartTime { get; set; }

    public TimeSpan EndTime { get; set; }

    public int DurationMinutes { get; set; } = 30;

    public string? Session { get; set; }

    public int MaxPatients { get; set; } = 20;

    public bool IsActive { get; set; } = true;

    public string Status { get; set; } = "Approved";

    public string? RejectionReason { get; set; }

    // Navigation
    public Doctor Doctor { get; set; } = null!;

    public ICollection<AppointmentSlot> AppointmentSlots { get; set; }
        = new List<AppointmentSlot>();
}