namespace backend.Models;

public class ServiceOrder
{
    public int ServiceOrderId { get; set; }

    public int EncounterId { get; set; }

    public int DoctorId { get; set; }

    public string Status { get; set; } = "Pending";

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public Encounter Encounter { get; set; } = null!;

    public Doctor Doctor { get; set; } = null!;

    public ICollection<ServiceOrderItem> Items { get; set; } = new List<ServiceOrderItem>();
}
