namespace backend.Models;

public class InventoryMedicine
{
    public int InventoryMedicineId { get; set; }
    public int MedicineId { get; set; }
    public int MinimumStock { get; set; }
    public bool TrackExpiry { get; set; } = true;

    public Medicine Medicine { get; set; } = null!;
}
