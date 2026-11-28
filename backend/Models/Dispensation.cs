namespace backend.Models;

public class Dispensation
{
    public int DispensationId { get; set; }
    public int PrescriptionId { get; set; }
    public int EncounterId { get; set; }
    public int PharmacistUserId { get; set; }
    public string Status { get; set; } = "Draft";
    public string? IdempotencyKey { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? CompletedAt { get; set; }
    public DateTime? CancelledAt { get; set; }

    public Prescription Prescription { get; set; } = null!;
    public Encounter Encounter { get; set; } = null!;
    public User PharmacistUser { get; set; } = null!;
    public ICollection<DispensationItem> Items { get; set; } = new List<DispensationItem>();
}
