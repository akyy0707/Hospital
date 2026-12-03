namespace backend.Models;

public class Encounter
{
    public int EncounterId { get; set; }
    public int PatientId { get; set; }
    public int AppointmentId { get; set; }
    public int DoctorId { get; set; }
    public int DepartmentId { get; set; }
    public string Status { get; set; } = "Open";
    public DateTime? CheckedInAt { get; set; }
    public DateTime? ClosedAt { get; set; }

    /// <summary>Mã ngẫu nhiên bệnh nhân xuất trình tại quầy thu ngân (không chứa thông tin cá nhân).</summary>
    public string? PaymentCode { get; set; }

    public Patient Patient { get; set; } = null!;
    public Appointment Appointment { get; set; } = null!;
    public Doctor Doctor { get; set; } = null!;
    public Department Department { get; set; } = null!;
    public ICollection<EncounterQrToken> QrTokens { get; set; } = new List<EncounterQrToken>();
    public ICollection<EncounterAccessLog> AccessLogs { get; set; } = new List<EncounterAccessLog>();
    public ICollection<EncounterReferral> Referrals { get; set; } = new List<EncounterReferral>();
    public ICollection<Prescription> Prescriptions { get; set; } = new List<Prescription>();
    public ICollection<Dispensation> Dispensations { get; set; } = new List<Dispensation>();
}
