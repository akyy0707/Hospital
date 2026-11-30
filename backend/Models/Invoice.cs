namespace backend.Models;

public class Invoice
{
    public int InvoiceId { get; set; }
    public int EncounterId { get; set; }
    public int PatientId { get; set; }
    public int CashierUserId { get; set; }
    public string InvoiceNumber { get; set; } = string.Empty;
    public string Status { get; set; } = "Unpaid";
    public decimal TotalAmount { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public Encounter Encounter { get; set; } = null!;
    public Patient Patient { get; set; } = null!;
    public User CashierUser { get; set; } = null!;
    public ICollection<InvoiceItem> Items { get; set; } = new List<InvoiceItem>();
    public ICollection<Payment> Payments { get; set; } = new List<Payment>();
}
