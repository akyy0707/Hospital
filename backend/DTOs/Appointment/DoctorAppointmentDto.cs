namespace backend.DTOs.Appointment;

public class DoctorAppointmentDto
{
    public int AppointmentId { get; set; }

    public string AppointmentCode { get; set; } = string.Empty;

    public int PatientId { get; set; }

    public string PatientName { get; set; } = string.Empty;

    public string? PatientPhone { get; set; }

    public string DepartmentName { get; set; } = string.Empty;

    public string ServiceName { get; set; } = string.Empty;

    public DateTime AppointmentDate { get; set; }

    public TimeSpan StartTime { get; set; }

    public TimeSpan EndTime { get; set; }

    public string? Reason { get; set; }

    public string? Note { get; set; }

    public string Status { get; set; } = string.Empty;
}