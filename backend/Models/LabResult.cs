namespace backend.Models;

public class LabResult
{
    public int LabResultId { get; set; }

    public int? MedicalRecordId { get; set; }

    public int? ServiceOrderItemId { get; set; }

    public int PatientId { get; set; }

    public string TestName { get; set; } = string.Empty;

    public string? Result { get; set; }

    public string? Unit { get; set; }

    public string? ReferenceRange { get; set; }

    public string? Conclusion { get; set; }

    public DateTime ResultDate { get; set; }

    public string? FileUrl { get; set; }

    // Navigation
    public MedicalRecord? MedicalRecord { get; set; }

    public Patient Patient { get; set; } = null!;

    public ServiceOrderItem? ServiceOrderItem { get; set; }
}