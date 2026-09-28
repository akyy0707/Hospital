namespace backend.Dtos;

public class CreateDiagnosisDto
{
    public int MedicalRecordId { get; set; }
    public string? DiagnosisCode { get; set; }
    public string DiagnosisName { get; set; } = string.Empty;
    public string? Description { get; set; }
    public bool IsPrimary { get; set; } = false;
}

public class UpdateDiagnosisDto
{
    public string? DiagnosisCode { get; set; }
    public string DiagnosisName { get; set; } = string.Empty;
    public string? Description { get; set; }
    public bool IsPrimary { get; set; } = false;
}

public class DiagnosisDto
{
    public int DiagnosisId { get; set; }
    public int MedicalRecordId { get; set; }
    public string? DiagnosisCode { get; set; }
    public string DiagnosisName { get; set; } = string.Empty;
    public string? Description { get; set; }
    public bool IsPrimary { get; set; }
}
