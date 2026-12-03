namespace backend.Dtos;

public class CreateMedicalRecordDto
{
    public int AppointmentId { get; set; }
    public string? Symptoms { get; set; }
    public string? Examination { get; set; }
    public string? Conclusion { get; set; }
    public string? Treatment { get; set; }
    public string? Note { get; set; }
}

public class UpdateMedicalRecordDto
{
    public string? Symptoms { get; set; }
    public string? Examination { get; set; }
    public string? Conclusion { get; set; }
    public string? Treatment { get; set; }
    public string? Note { get; set; }
}

public class MedicalRecordDetailDto
{
    public int MedicalRecordId { get; set; }
    public int PatientId { get; set; }
    public string PatientName { get; set; } = string.Empty;
    public int DoctorId { get; set; }
    public string DoctorName { get; set; } = string.Empty;
    public int AppointmentId { get; set; }
    public DateTime VisitDate { get; set; }
    public string? Symptoms { get; set; }
    public string? Examination { get; set; }
    public string? Conclusion { get; set; }
    public string? Treatment { get; set; }
    public string? Note { get; set; }
    public List<DiagnosisDto> Diagnoses { get; set; } = new();
    public List<PrescriptionSummaryDto> Prescriptions { get; set; } = new();
}

public class MedicalRecordListItemDto
{
    public int MedicalRecordId { get; set; }
    public int AppointmentId { get; set; }
    public int PatientId { get; set; }
    public string PatientName { get; set; } = string.Empty;
    public int DoctorId { get; set; }
    public string DoctorName { get; set; } = string.Empty;
    public DateTime VisitDate { get; set; }
    public string? Conclusion { get; set; }
    public string? PrimaryDiagnosisName { get; set; }
}
