namespace backend.Models;

public class MedicalRecord
{
    public int MedicalRecordId { get; set; }

    public int PatientId { get; set; }

    public int DoctorId { get; set; }

    public int AppointmentId { get; set; }

    public int? EncounterId { get; set; }

    public int? DepartmentId { get; set; }

    public string Status { get; set; } = "Draft";

    public DateTime? SignedAt { get; set; }

    public DateTime VisitDate { get; set; }

    public string? Symptoms { get; set; }

    public string? Examination { get; set; }

    public string? Conclusion { get; set; }

    public string? Treatment { get; set; }

    public string? Note { get; set; }

    // Navigation
    public Patient Patient { get; set; } = null!;

    public Doctor Doctor { get; set; } = null!;

    public Appointment Appointment { get; set; } = null!;

    public Encounter? Encounter { get; set; }

    public Department? Department { get; set; }

    public ICollection<Diagnosis> Diagnoses { get; set; }
        = new List<Diagnosis>();

    public ICollection<Prescription> Prescriptions { get; set; }
        = new List<Prescription>();

    public ICollection<LabResult> LabResults { get; set; }
        = new List<LabResult>();

    public ICollection<ImagingResult> ImagingResults { get; set; }
        = new List<ImagingResult>();
}