namespace backend.Models;

public class DispensationItem
{
    public int DispensationItemId { get; set; }
    public int DispensationId { get; set; }
    public int PrescriptionItemId { get; set; }
    public int MedicineBatchId { get; set; }
    public int QuantityPrescribed { get; set; }
    public int QuantityDispensed { get; set; }
    public decimal UnitPrice { get; set; }

    public Dispensation Dispensation { get; set; } = null!;
    public PrescriptionItem PrescriptionItem { get; set; } = null!;
    public MedicineBatch MedicineBatch { get; set; } = null!;
    public ICollection<StockTransaction> StockTransactions { get; set; } = new List<StockTransaction>();
}
