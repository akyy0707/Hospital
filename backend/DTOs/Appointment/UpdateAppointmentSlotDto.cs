using System.ComponentModel.DataAnnotations;

namespace backend.DTOs.Appointment;

public class UpdateAppointmentSlotDto
{
    [DataType(DataType.Date)]
    public DateTime SlotDate { get; set; }

    public TimeSpan StartTime { get; set; }

    public TimeSpan EndTime { get; set; }

    [Range(1, 1000)]
    public int MaxPatients { get; set; }

    [RegularExpression("^(Available|Unavailable)$")]
    public string Status { get; set; } = "Available";
}