namespace backend.Models;

public class EncounterAccessLog
{
    public int EncounterAccessLogId { get; set; }
    public int EncounterId { get; set; }
    public int UserId { get; set; }
    public int? EncounterQrTokenId { get; set; }
    public string Action { get; set; } = "QrResolved";
    public DateTime AccessedAt { get; set; } = DateTime.UtcNow;

    public Encounter Encounter { get; set; } = null!;
    public User User { get; set; } = null!;
    public EncounterQrToken? EncounterQrToken { get; set; }
}
