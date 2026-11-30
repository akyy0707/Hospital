namespace backend.Models;

public class PaymentTransaction
{
    public int TransactionId { get; set; }
    public int PaymentId { get; set; }
    public int ProcessorUserId { get; set; }
    public string TransactionType { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public string IdempotencyKey { get; set; } = string.Empty;
    public string? ReferenceNumber { get; set; }
    public string? Reason { get; set; }
    public string? FailureMessage { get; set; }
    public decimal Amount { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public Payment Payment { get; set; } = null!;
    public User ProcessorUser { get; set; } = null!;
}
