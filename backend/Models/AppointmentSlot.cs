namespace backend.Models;

public class AppointmentSlot
{
    public int SlotId { get; set; }

    public int ScheduleId { get; set; }

    public DateTime SlotDate { get; set; }

    public TimeSpan StartTime { get; set; }

    public TimeSpan EndTime { get; set; }

    public string Status { get; set; } = "Available";

    public int MaxPatients { get; set; } = 1;

    public int BookedCount { get; set; } = 0;

    // Navigation
    public DoctorSchedule Schedule { get; set; } = null!;

    public ICollection<Appointment> Appointments { get; set; }
        = new List<Appointment>();
}