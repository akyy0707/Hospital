namespace backend.Models;

public class InvoiceItem
{
    public int InvoiceItemId { get; set; }
    public int InvoiceId { get; set; }
    public string Description { get; set; } = string.Empty;
    public int? ServiceOrderItemId { get; set; }
    public int? DispensationItemId { get; set; }
    public int Quantity { get; set; }
    public decimal UnitPrice { get; set; }
    public decimal LineTotal { get; set; }

    public Invoice Invoice { get; set; } = null!;
    public ServiceOrderItem? ServiceOrderItem { get; set; }
    public DispensationItem? DispensationItem { get; set; }
}
