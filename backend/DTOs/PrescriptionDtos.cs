namespace backend.Dtos;

public class PrescriptionItemInputDto
{
    public int MedicineId { get; set; }
    public int Quantity { get; set; }
    public string? Dosage { get; set; }
    public string? Frequency { get; set; }
    public string? Duration { get; set; }
    public string? Instruction { get; set; }
}

public class CreatePrescriptionDto
{
    public int MedicalRecordId { get; set; }
    public string? Note { get; set; }
    public List<PrescriptionItemInputDto> Items { get; set; } = new();
}

public class AddPrescriptionItemDto
{
    public int MedicineId { get; set; }
    public int Quantity { get; set; }
    public string? Dosage { get; set; }
    public string? Frequency { get; set; }
    public string? Duration { get; set; }
    public string? Instruction { get; set; }
}

public class UpdatePrescriptionItemDto
{
    public int Quantity { get; set; }
    public string? Dosage { get; set; }
    public string? Frequency { get; set; }
    public string? Duration { get; set; }
    public string? Instruction { get; set; }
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

public class PrescriptionSummaryDto
{
    public int PrescriptionId { get; set; }
    public int MedicalRecordId { get; set; }
    public string PrescriptionCode { get; set; } = string.Empty;
    public DateTime PrescriptionDate { get; set; }
    public int ItemCount { get; set; }
}

public class PrescriptionDetailDto
{
    public int PrescriptionId { get; set; }
    public int MedicalRecordId { get; set; }
    public int DoctorId { get; set; }
    public string DoctorName { get; set; } = string.Empty;
    public int PatientId { get; set; }
    public string PatientName { get; set; } = string.Empty;
    public string PrescriptionCode { get; set; } = string.Empty;
    public DateTime PrescriptionDate { get; set; }
    public string? Note { get; set; }
    public List<PrescriptionItemDto> Items { get; set; } = new();
}
