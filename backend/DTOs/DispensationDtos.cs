namespace backend.Dtos;

public class DispensationItemInputDto
{
    public int PrescriptionItemId { get; set; }
    public int MedicineBatchId { get; set; }
    public int QuantityDispensed { get; set; }
}

public class ConfirmDispensationDto
{
    public string? IdempotencyKey { get; set; }
    public List<DispensationItemInputDto> Items { get; set; } = new();
}

public class DispensationResponseDto
{
    public int DispensationId { get; set; }
    public int PrescriptionId { get; set; }
    public int EncounterId { get; set; }
    public int PharmacistUserId { get; set; }
    public string Status { get; set; } = string.Empty;
    public string? IdempotencyKey { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? CompletedAt { get; set; }
    public DateTime? CancelledAt { get; set; }
}

public class PharmacyPrescriptionDto
{
    public int PrescriptionId { get; set; }
    public int EncounterId { get; set; }
    public string PrescriptionCode { get; set; } = string.Empty;
    public string PatientName { get; set; } = string.Empty;
    public DateTime PrescriptionDate { get; set; }

    /// <summary>NoInvoice | Unpaid | Paid. Chỉ cấp thuốc khi Paid.</summary>
    public string PaymentStatus { get; set; } = "NoInvoice";
    public bool IsPaid => PaymentStatus == "Paid";
    public List<PharmacyPrescriptionItemDto> Items { get; set; } = new();
}

/// <summary>Kết quả nhà thuốc quét mã nhận thuốc của bệnh nhân.</summary>
public class PharmacyPickupDto
{
    public int EncounterId { get; set; }
    public string PatientName { get; set; } = string.Empty;
    public string? AppointmentCode { get; set; }
    /// <summary>NoInvoice | Unpaid | Paid.</summary>
    public string PaymentStatus { get; set; } = "NoInvoice";
    public bool IsPaid => PaymentStatus == "Paid";
    /// <summary>Lý do không cấp được (chưa thanh toán, đã nhận đủ, không có đơn); null nếu cấp được.</summary>
    public string? Message { get; set; }
    public List<PharmacyPrescriptionDto> Prescriptions { get; set; } = new();
}

public class PharmacyPrescriptionItemDto
{
    public int PrescriptionItemId { get; set; }
    public int MedicineId { get; set; }
    public string MedicineName { get; set; } = string.Empty;
    public string Unit { get; set; } = string.Empty;
    public int Quantity { get; set; }
    public int AlreadyDispensed { get; set; }
}

public class PharmacyBatchDto
{
    public int MedicineBatchId { get; set; }
    public string BatchNumber { get; set; } = string.Empty;
    public DateTime ExpiryDate { get; set; }
    public int QuantityOnHand { get; set; }
}

public class CreateMedicineBatchDto
{
    public int MedicineId { get; set; }
    public string BatchNumber { get; set; } = string.Empty;
    public DateTime ExpiryDate { get; set; }
    public decimal? CostPrice { get; set; }
    public int OpeningQuantity { get; set; }
}

public class AdjustStockDto
{
    public int MedicineBatchId { get; set; }
    public int Quantity { get; set; }
    public string TransactionType { get; set; } = "ADJUSTMENT";
    public string? Reason { get; set; }
    public string? IdempotencyKey { get; set; }
}

public class MedicineBatchResponseDto
{
    public int MedicineBatchId { get; set; }
    public int MedicineId { get; set; }
    public string BatchNumber { get; set; } = string.Empty;
    public DateTime ExpiryDate { get; set; }
    public decimal? CostPrice { get; set; }
    public int QuantityOnHand { get; set; }
    public bool IsActive { get; set; }
    public DateTime CreatedAt { get; set; }
}
