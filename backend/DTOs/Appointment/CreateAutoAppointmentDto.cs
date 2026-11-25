using System.ComponentModel.DataAnnotations;

namespace backend.DTOs.Appointment;

public class CreateAutoAppointmentDto
{
    [Required]
    public int DepartmentId { get; set; }

    public int? ServiceId { get; set; }

    [Required]
    public DateTime SlotDate { get; set; }

    [Required]
    public TimeSpan StartTime { get; set; }

    [Required]
    [MaxLength(500)]
    public string Reason { get; set; } = string.Empty;

    [MaxLength(1000)]
    public string? Note { get; set; }
}
