namespace backend.Models;

public class StockTransaction
{
    public int StockTransactionId { get; set; }
    public int MedicineBatchId { get; set; }
    public int PerformedByUserId { get; set; }
    public int? DispensationItemId { get; set; }
    public string TransactionType { get; set; } = string.Empty;
    public int Quantity { get; set; }
    public string? Reason { get; set; }
    public string? IdempotencyKey { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public MedicineBatch MedicineBatch { get; set; } = null!;
    public User PerformedByUser { get; set; } = null!;
    public DispensationItem? DispensationItem { get; set; }
}
