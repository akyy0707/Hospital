namespace backend.DTOs.Appointment;

public class AutoAvailableSlotDto
{
    public TimeSpan StartTime { get; set; }
    public TimeSpan EndTime { get; set; }
    public int AvailableCount { get; set; }
}
