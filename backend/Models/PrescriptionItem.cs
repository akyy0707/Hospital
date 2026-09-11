namespace backend.Models;

public class PrescriptionItem
{
    public int PrescriptionItemId { get; set; }

    public int PrescriptionId { get; set; }

    public int MedicineId { get; set; }

    public int Quantity { get; set; }

    public string? Dosage { get; set; }

    public string? Frequency { get; set; }

    public string? Duration { get; set; }

    public string? Instruction { get; set; }

    // Navigation
    public Prescription Prescription { get; set; } = null!;

    public Medicine Medicine { get; set; } = null!;
}