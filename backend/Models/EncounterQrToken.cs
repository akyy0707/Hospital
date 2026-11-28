namespace backend.Models;

public class EncounterQrToken
{
    public int EncounterQrTokenId { get; set; }
    public int EncounterId { get; set; }
    public int IssuedByUserId { get; set; }
    public string TokenHash { get; set; } = string.Empty;
    public DateTime IssuedAt { get; set; } = DateTime.UtcNow;
    public DateTime ExpiresAt { get; set; }
    public DateTime? ConsumedAt { get; set; }
    public DateTime? RevokedAt { get; set; }

    public Encounter Encounter { get; set; } = null!;
    public User IssuedByUser { get; set; } = null!;
}
