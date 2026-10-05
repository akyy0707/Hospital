namespace backend.DTOs.Appointment;

public class AppointmentDto
{
    public int AppointmentId { get; set; }

    public string AppointmentCode { get; set; } = string.Empty;

    public int PatientId { get; set; }

    public int DoctorId { get; set; }

    public string DoctorName { get; set; } = string.Empty;

    public int DepartmentId { get; set; }

    public string DepartmentName { get; set; } = string.Empty;

    public int? ServiceId { get; set; }

    public int SlotId { get; set; }

    public DateTime AppointmentDate { get; set; }

    public string? Reason { get; set; }

    public string? Note { get; set; }

    public string Status { get; set; } = string.Empty;

    public DateTime CreatedAt { get; set; }

    public DateTime? CancelledAt { get; set; }
}