namespace backend.Models;

public class Patient
{
    public int PatientId { get; set; }

    public int UserId { get; set; }

    public string PatientCode { get; set; } = string.Empty;

    public string? CCCD { get; set; }

    public string? EmergencyContact { get; set; }

    public string? EmergencyPhone { get; set; }

    public string? InsuranceNumber { get; set; }

    public string? BloodType { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.Now;

    // Navigation
    public User User { get; set; } = null!;

    public ICollection<Appointment> Appointments { get; set; }
        = new List<Appointment>();

    public ICollection<MedicalRecord> MedicalRecords { get; set; }
        = new List<MedicalRecord>();

    public ICollection<Prescription> Prescriptions { get; set; }
        = new List<Prescription>();

    public ICollection<LabResult> LabResults { get; set; }
        = new List<LabResult>();

    public ICollection<ImagingResult> ImagingResults { get; set; }
        = new List<ImagingResult>();
}