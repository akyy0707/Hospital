namespace backend.Dtos;

/// <summary>One patient or doctor option returned by the clinical name lookup.</summary>
public sealed record MedicalRecordLookupDto(int Id, string FullName);
