namespace backend.DTOs.Appointment;

public class AvailableSlotDto
{
    public int SlotId { get; set; }

    public int ScheduleId { get; set; }

    public int DoctorId { get; set; }

    public string DoctorName { get; set; } = string.Empty;

    public int DepartmentId { get; set; }

    public string DepartmentName { get; set; } = string.Empty;

    public DateTime SlotDate { get; set; }

    public TimeSpan StartTime { get; set; }

    public TimeSpan EndTime { get; set; }

    public string Status { get; set; } = string.Empty;

    public int MaxPatients { get; set; }

    public int BookedCount { get; set; }

    public int RemainingSlots =>
        Math.Max(0, MaxPatients - BookedCount);
}