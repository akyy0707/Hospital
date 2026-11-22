namespace backend.Models;

public class Encounter
{
    public int EncounterId { get; set; }
    public int PatientId { get; set; }
    public int AppointmentId { get; set; }
    public int DoctorId { get; set; }
    public int DepartmentId { get; set; }
    public string Status { get; set; } = "Open";
    public DateTime CheckedInAt { get; set; } = DateTime.UtcNow;
    public DateTime? ClosedAt { get; set; }

    public Patient Patient { get; set; } = null!;
    public Appointment Appointment { get; set; } = null!;
    public Doctor Doctor { get; set; } = null!;
    public Department Department { get; set; } = null!;
    public ICollection<EncounterQrToken> QrTokens { get; set; } = new List<EncounterQrToken>();
    public ICollection<EncounterAccessLog> AccessLogs { get; set; } = new List<EncounterAccessLog>();
}
