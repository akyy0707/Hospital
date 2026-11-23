namespace backend.Models;

public class Prescription
{
    public int PrescriptionId { get; set; }

    public int MedicalRecordId { get; set; }

    public int DoctorId { get; set; }

    public int PatientId { get; set; }

    public int? EncounterId { get; set; }

    public string PrescriptionCode { get; set; } = string.Empty;

    public DateTime PrescriptionDate { get; set; } = DateTime.Now;

    public string? Note { get; set; }

    // Navigation
    public MedicalRecord MedicalRecord { get; set; } = null!;

    public Doctor Doctor { get; set; } = null!;

    public Patient Patient { get; set; } = null!;

    public Encounter? Encounter { get; set; }

    public ICollection<PrescriptionItem> PrescriptionItems { get; set; }
        = new List<PrescriptionItem>();

    public ICollection<Dispensation> Dispensations { get; set; }
        = new List<Dispensation>();
}