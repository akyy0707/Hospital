namespace backend.DTOs.Patient;

public class MedicalHistoryDto
{
    public int MedicalRecordId { get; set; }

    public DateTime VisitDate { get; set; }

    public int DoctorId { get; set; }

    public string DoctorName { get; set; } = string.Empty;

    public int DepartmentId { get; set; }

    public string DepartmentName { get; set; } = string.Empty;

    public int AppointmentId { get; set; }

    public string? Symptoms { get; set; }

    public string? Examination { get; set; }

    public string? Conclusion { get; set; }

    public string? Treatment { get; set; }

    public string? Note { get; set; }

    public List<DiagnosisDto> Diagnoses { get; set; } = new();

    public List<PrescriptionDto> Prescriptions { get; set; } = new();

    public List<LabResultDto> LabResults { get; set; } = new();

    public List<ImagingResultDto> ImagingResults { get; set; } = new();
}

public class DiagnosisDto
{
    public int DiagnosisId { get; set; }

    public string? DiagnosisCode { get; set; }

    public string DiagnosisName { get; set; } = string.Empty;

    public string? Description { get; set; }

    public bool IsPrimary { get; set; }
}

public class PrescriptionDto
{
    public int PrescriptionId { get; set; }

    public string PrescriptionCode { get; set; } = string.Empty;

    public DateTime PrescriptionDate { get; set; }

    public string? Note { get; set; }

    public List<PrescriptionItemDto> Items { get; set; } = new();
}

public class PrescriptionItemDto
{
    public int PrescriptionItemId { get; set; }

    public int MedicineId { get; set; }

    public string MedicineName { get; set; } = string.Empty;

    public string Unit { get; set; } = string.Empty;

    public int Quantity { get; set; }

    public string? Dosage { get; set; }

    public string? Frequency { get; set; }

    public string? Duration { get; set; }

    public string? Instruction { get; set; }
}

public class LabResultDto
{
    public int LabResultId { get; set; }

    public string TestName { get; set; } = string.Empty;

    public string? Result { get; set; }

    public string? Unit { get; set; }

    public string? ReferenceRange { get; set; }

    public string? Conclusion { get; set; }

    public DateTime ResultDate { get; set; }

    public string? FileUrl { get; set; }
}

public class ImagingResultDto
{
    public int ImagingResultId { get; set; }

    public string ImagingType { get; set; } = string.Empty;

    public string? Description { get; set; }

    public string? Conclusion { get; set; }

    public DateTime ResultDate { get; set; }

    public string? FileUrl { get; set; }
}