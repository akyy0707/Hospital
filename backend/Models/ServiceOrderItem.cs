namespace backend.Models;

public class ServiceOrderItem
{
    public int ServiceOrderItemId { get; set; }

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
}
