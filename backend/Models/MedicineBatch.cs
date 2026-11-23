namespace backend.Models;

public class MedicineBatch
{
    public int MedicineBatchId { get; set; }
    public int MedicineId { get; set; }
    public string BatchNumber { get; set; } = string.Empty;
    public DateTime ExpiryDate { get; set; }
    public decimal? CostPrice { get; set; }
    public int QuantityOnHand { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public Medicine Medicine { get; set; } = null!;
    public ICollection<StockTransaction> StockTransactions { get; set; } = new List<StockTransaction>();
    public ICollection<DispensationItem> DispensationItems { get; set; } = new List<DispensationItem>();
}
