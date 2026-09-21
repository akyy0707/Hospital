using System.ComponentModel.DataAnnotations;

namespace backend.DTOs.Appointment;

public class CreateAppointmentDto
{
    [Required]
    public int DoctorId { get; set; }

    [Required]
    public int DepartmentId { get; set; }

    [Required]
    public int ServiceId { get; set; }

    [Required]
    public int SlotId { get; set; }

    [MaxLength(500)]
    public string? Reason { get; set; }

    [MaxLength(1000)]
    public string? Note { get; set; }
}