namespace backend.Models;

public class ImagingResult
{
    public int ImagingResultId { get; set; }

    public int? MedicalRecordId { get; set; }

    public int? ServiceOrderItemId { get; set; }

    public int PatientId { get; set; }

    public string ImagingType { get; set; } = string.Empty;

    public string? Description { get; set; }

    public string? Conclusion { get; set; }

    public DateTime ResultDate { get; set; }

    public string? FileUrl { get; set; }

    // Navigation
    public MedicalRecord? MedicalRecord { get; set; }

    public Patient Patient { get; set; } = null!;

    public ServiceOrderItem? ServiceOrderItem { get; set; }
}