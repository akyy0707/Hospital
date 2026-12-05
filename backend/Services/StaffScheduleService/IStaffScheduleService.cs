using backend.DTOs.StaffSchedules;

namespace backend.Services.StaffScheduleService;

public interface IStaffScheduleService
{
    Task<List<StaffShiftScheduleDto>> GetMySchedulesAsync(int userId, CancellationToken cancellationToken = default);
    Task<List<StaffShiftScheduleDto>> GetAllAsync(CancellationToken cancellationToken = default);
    Task<List<StaffShiftAssigneeDto>> GetAssigneesAsync(CancellationToken cancellationToken = default);
    Task<StaffShiftScheduleDto?> CreateMyScheduleAsync(int userId, CreateStaffShiftRequest request, CancellationToken cancellationToken = default);
    Task<StaffShiftScheduleDto> CreateAssignmentAsync(CreateStaffShiftAssignmentRequest request, CancellationToken cancellationToken = default);
    Task<StaffShiftScheduleDto?> UpdateAsync(int id, UpdateStaffShiftRequest request, CancellationToken cancellationToken = default);
    Task<StaffShiftScheduleDto?> ApproveAsync(int id, ApproveStaffShiftRequest request, CancellationToken cancellationToken = default);
    Task<StaffShiftScheduleDto?> RejectAsync(int id, string reason, CancellationToken cancellationToken = default);
    Task<bool> CancelMyScheduleAsync(int userId, int id, CancellationToken cancellationToken = default);
    Task<bool> DeleteAsync(int id, CancellationToken cancellationToken = default);
}
