namespace backend.DTOs.Billing;

public class CreateInvoiceRequest
{
    public int EncounterId { get; set; }
}

public class CreatePaymentRequest
{
    public decimal Amount { get; set; }
    public string Method { get; set; } = string.Empty;
    public string Status { get; set; } = "SUCCEEDED";
    public string? ReferenceNumber { get; set; }
    public string IdempotencyKey { get; set; } = string.Empty;
    public string? FailureMessage { get; set; }
}

public class CreateRefundRequest
{
    public decimal Amount { get; set; }
    public string Reason { get; set; } = string.Empty;
    public string Status { get; set; } = "SUCCEEDED";
    public string IdempotencyKey { get; set; } = string.Empty;
    public string? FailureMessage { get; set; }
}

public class BillableEncounterResponse
{
    public int EncounterId { get; set; }
    public string PatientName { get; set; } = string.Empty;
    public DateTime AppointmentDate { get; set; }
    public string? ServiceName { get; set; }
    public decimal ServicePrice { get; set; }
}

public class InvoiceResponse
{
    public int InvoiceId { get; set; }
    public string InvoiceNumber { get; set; } = string.Empty;
    public int EncounterId { get; set; }
    public int PatientId { get; set; }
    public string PatientName { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public decimal TotalAmount { get; set; }
    public decimal AmountPaid { get; set; }
    public decimal AmountRefunded { get; set; }
    public decimal BalanceDue { get; set; }
    public DateTime CreatedAt { get; set; }
    public List<InvoiceItemResponse> Items { get; set; } = new();
    public List<PaymentResponse> Payments { get; set; } = new();
}

public class InvoiceItemResponse
{
    public int InvoiceItemId { get; set; }
    public string Description { get; set; } = string.Empty;
    public int Quantity { get; set; }
    public decimal UnitPrice { get; set; }
    public decimal LineTotal { get; set; }
}

public class PaymentResponse
{
    public int PaymentId { get; set; }
    public string Status { get; set; } = string.Empty;
    public string Method { get; set; } = string.Empty;
    public string? ReferenceNumber { get; set; }
    public decimal Amount { get; set; }
    public decimal AmountRefunded { get; set; }
    public DateTime CreatedAt { get; set; }
    public List<PaymentTransactionResponse> Transactions { get; set; } = new();
}

public class PaymentTransactionResponse
{
    public int TransactionId { get; set; }
    public int ProcessorUserId { get; set; }
    public string TransactionType { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public decimal Amount { get; set; }
    public string? ReferenceNumber { get; set; }
    public string? Reason { get; set; }
    public string? FailureMessage { get; set; }
    public DateTime CreatedAt { get; set; }
}
