using backend.DTOs.Billing;

namespace backend.DTOs.Patient;

public class PatientEncounterSummaryDto
{
    public int EncounterId { get; set; }
    public string AppointmentCode { get; set; } = string.Empty;
    public DateTime AppointmentDate { get; set; }
    public string DoctorName { get; set; } = string.Empty;
    public string DepartmentName { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public string? PrimaryDiagnosis { get; set; }
    public string? InvoiceStatus { get; set; }
}

public class PatientEncounterDetailDto
{
    public int EncounterId { get; set; }
    public string AppointmentCode { get; set; } = string.Empty;
    public DateTime AppointmentDate { get; set; }
    public string? Reason { get; set; }
    public string DoctorName { get; set; } = string.Empty;
    public string DepartmentName { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public DateTime? CheckedInAt { get; set; }
    public DateTime? ClosedAt { get; set; }
    public List<PatientEncounterReferralDto> Referrals { get; set; } = new();
    public PatientEncounterRecordDto? MedicalRecord { get; set; }
    public List<PatientEncounterServiceItemDto> ServiceItems { get; set; } = new();
    public List<PatientEncounterPrescriptionDto> Prescriptions { get; set; } = new();
    public InvoiceResponse? Invoice { get; set; }
}

public class PatientEncounterReferralDto
{
    public string FromDepartment { get; set; } = string.Empty;
    public string ToDepartment { get; set; } = string.Empty;
    public string ToDoctor { get; set; } = string.Empty;
    public string Reason { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
}

public class PatientEncounterRecordDto
{
    public int MedicalRecordId { get; set; }
    public string Status { get; set; } = string.Empty;
    public DateTime? SignedAt { get; set; }
    public string? Symptoms { get; set; }
    public string? Examination { get; set; }
    public string? Conclusion { get; set; }
    public string? Treatment { get; set; }
    public string? Note { get; set; }
    public List<PatientEncounterDiagnosisDto> Diagnoses { get; set; } = new();
}

public class PatientEncounterDiagnosisDto
{
    public string? Code { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public bool IsPrimary { get; set; }
}

public class PatientEncounterServiceItemDto
{
    public int ServiceOrderItemId { get; set; }
    public string Type { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public DateTime OrderedAt { get; set; }
    public DateTime? CompletedAt { get; set; }
    public string? Result { get; set; }
    public string? Unit { get; set; }
    public string? ReferenceRange { get; set; }
    public string? Description { get; set; }
    public string? Conclusion { get; set; }
    public DateTime? ResultDate { get; set; }
    public string? FileUrl { get; set; }
}

public class PatientEncounterPrescriptionDto
{
    public int PrescriptionId { get; set; }
    public string PrescriptionCode { get; set; } = string.Empty;
    public DateTime PrescriptionDate { get; set; }
    public string? Note { get; set; }
    public string DispensationStatus { get; set; } = "NotDispensed";
    public List<PatientEncounterMedicineDto> Items { get; set; } = new();
}

public class PatientEncounterMedicineDto
{
    public string MedicineName { get; set; } = string.Empty;
    public string? Unit { get; set; }
    public int Quantity { get; set; }
    public int QuantityDispensed { get; set; }
    public string? Dosage { get; set; }
    public string? Frequency { get; set; }
    public string? Duration { get; set; }
    public string? Instruction { get; set; }
}