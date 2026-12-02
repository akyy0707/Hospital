using backend.DTOs;

namespace backend.Services.EncounterService;

public interface IEncounterService
{
    Task<EncounterQrDto?> IssueQrAsync(int userId, int appointmentId);
    Task<ResolveEncounterQrDto?> ResolveQrAsync(int userId, string token);
    Task<IReadOnlyList<EncounterDetailsResponse>> GetMyOpenAsync(int userId);
    Task<EncounterDetailsResponse?> GetByIdAsync(int userId, int encounterId);
    Task<EncounterDetailsResponse?> CloseAsync(int userId, int encounterId);

    Task<EncounterDetailsResponse?> CheckInByStaffAsync(int userId, int appointmentId);

    Task<IReadOnlyList<EncounterDetailsResponse>> GetQueueAsync();

    Task<EncounterReferralResponse?> CreateReferralAsync(
        int userId,
        int encounterId,
        CreateEncounterReferralRequest request);
}
