namespace backend.DTOs.ImagingResults;

public sealed class ImagingResultDto
{
    public int ImagingResultId { get; set; }
    public int? MedicalRecordId { get; set; }
    public int? ServiceOrderItemId { get; set; }
    public int? EncounterId { get; set; }
    public int PatientId { get; set; }
    public string ImagingType { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string? Conclusion { get; set; }
    public DateTime ResultDate { get; set; }
    public string? FileUrl { get; set; }
}
