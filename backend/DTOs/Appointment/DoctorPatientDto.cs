namespace backend.DTOs.Appointment;

public class DoctorPatientDto
{
    public int PatientId { get; set; }

    public string FullName { get; set; } = string.Empty;

    public string? Phone { get; set; }

    public string? Gender { get; set; }

    public DateTime? DateOfBirth { get; set; }

    public int AppointmentCount { get; set; }

    public DateTime LastAppointmentDate { get; set; }
}