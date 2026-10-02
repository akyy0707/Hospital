using System.ComponentModel.DataAnnotations;

namespace backend.DTOs.Appointment;

public class CreateAppointmentSlotDto
{
    [Range(1, int.MaxValue)]
    public int ScheduleId { get; set; }

    [DataType(DataType.Date)]
    public DateTime SlotDate { get; set; }

    public TimeSpan StartTime { get; set; }

    public TimeSpan EndTime { get; set; }

    [Range(1, 1000)]
    public int MaxPatients { get; set; } = 1;
}