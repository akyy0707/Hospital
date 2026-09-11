namespace backend.Models;

public class Diagnosis
{
    public int DiagnosisId { get; set; }

    public int MedicalRecordId { get; set; }

    public string? DiagnosisCode { get; set; }

    public string DiagnosisName { get; set; } = string.Empty;

    public string? Description { get; set; }

    public bool IsPrimary { get; set; } = false;

    // Navigation
    public MedicalRecord MedicalRecord { get; set; } = null!;
}