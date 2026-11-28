namespace backend.Models;

public class Appointment
{
    public int AppointmentId { get; set; }

    public int PatientId { get; set; }

    public int DoctorId { get; set; }

    public int DepartmentId { get; set; }

    public int? ServiceId { get; set; }

    public int SlotId { get; set; }

    public string AppointmentCode { get; set; } = string.Empty;

    public DateTime AppointmentDate { get; set; }

    public string? Reason { get; set; }

    public string Status { get; set; } = "Pending";

    public string? Note { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.Now;

    public DateTime? CancelledAt { get; set; }

    // Navigation
    public Patient Patient { get; set; } = null!;

    public Doctor Doctor { get; set; } = null!;

    public Department Department { get; set; } = null!;

    public Service? Service { get; set; }

    public AppointmentSlot Slot { get; set; } = null!;

    public MedicalRecord? MedicalRecord { get; set; }
    public Encounter? Encounter { get; set; }
}