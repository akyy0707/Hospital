namespace backend.Models;

public class InvoiceItem
{
    public int InvoiceItemId { get; set; }
    public int InvoiceId { get; set; }
    public string Description { get; set; } = string.Empty;
    public int? ServiceOrderItemId { get; set; }
    public int? DispensationItemId { get; set; }

    /// <summary>Dòng thuốc được thu tiền trước khi cấp phát (giá chốt tại lúc lập hóa đơn).</summary>
    public int? PrescriptionItemId { get; set; }
    public int Quantity { get; set; }
    public decimal UnitPrice { get; set; }
    public decimal LineTotal { get; set; }

    public Invoice Invoice { get; set; } = null!;
    public ServiceOrderItem? ServiceOrderItem { get; set; }
    public DispensationItem? DispensationItem { get; set; }
    public PrescriptionItem? PrescriptionItem { get; set; }
}
