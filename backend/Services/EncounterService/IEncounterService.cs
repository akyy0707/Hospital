using backend.DTOs;

namespace backend.Services.EncounterService;

public interface IEncounterService
{
    Task<EncounterQrDto?> IssueQrAsync(int userId, int appointmentId);
    Task<ResolveEncounterQrDto?> ResolveQrAsync(int userId, string token);
}
