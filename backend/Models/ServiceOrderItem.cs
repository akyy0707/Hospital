namespace backend.Models;

public class ServiceOrderItem
{
    public int ServiceOrderItemId { get; set; }
<<<<<<< HEAD
    public int EncounterId { get; set; }
    public int? ServiceId { get; set; }
    public string Description { get; set; } = string.Empty;
    public int Quantity { get; set; }
    public decimal UnitPrice { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public Encounter Encounter { get; set; } = null!;
    public Service? Service { get; set; }
    public ICollection<InvoiceItem> InvoiceItems { get; set; } = new List<InvoiceItem>();
=======

    public int ServiceOrderId { get; set; }

    public string Type { get; set; } = string.Empty;

    public string Name { get; set; } = string.Empty;

    public string Status { get; set; } = "Pending";

    public DateTime OrderedAt { get; set; } = DateTime.UtcNow;

    public DateTime? StartedAt { get; set; }

    public DateTime? CompletedAt { get; set; }

    public ServiceOrder ServiceOrder { get; set; } = null!;

    public LabResult? LabResult { get; set; }

    public ImagingResult? ImagingResult { get; set; }
>>>>>>> 008710658634eba5726c4c26ac3dfa2c71c12dbc
}
