
namespace backend.DTOs.LabResults;

public class LabResultDto
{
    public int LabResultId { get; set; }

    public int? MedicalRecordId { get; set; }

    public int? ServiceOrderItemId { get; set; }

    public int? EncounterId { get; set; }

    public int PatientId { get; set; }

    public string TestName { get; set; } = string.Empty;

    public string? Result { get; set; }

    public string? Unit { get; set; }

    public string? ReferenceRange { get; set; }

    public string? Conclusion { get; set; }

    public DateTime ResultDate { get; set; }

    public string? FileUrl { get; set; }
}