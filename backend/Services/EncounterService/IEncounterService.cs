using backend.DTOs;

namespace backend.Services.EncounterService;

public interface IEncounterService
{
    Task<EncounterQrDto?> IssueQrAsync(int userId, int appointmentId);
    Task<ResolveEncounterQrDto?> ResolveQrAsync(int userId, string token);
    Task<IReadOnlyList<EncounterDetailsResponse>> GetMyOpenAsync(int userId);
    Task<EncounterDetailsResponse?> GetByIdAsync(int userId, int encounterId);
    Task<EncounterReferralResponse?> CreateReferralAsync(
        int userId,
        int encounterId,
        CreateEncounterReferralRequest request);
}
