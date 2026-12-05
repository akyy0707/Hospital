using backend.Data;
using backend.DTOs.StaffSchedules;
using backend.Models;
using Microsoft.EntityFrameworkCore;

namespace backend.Services.StaffScheduleService;

public sealed class StaffScheduleService : IStaffScheduleService
{
    private static readonly string[] ExcludedRoles = ["ADMIN", "HR_MANAGER", "PATIENT"];
    private const string Pending = "Pending";
    private const string Approved = "Approved";

    private readonly HospitalDbContext _context;

    public StaffScheduleService(HospitalDbContext context)
    {
        _context = context;
    }

    public Task<List<StaffShiftScheduleDto>> GetMySchedulesAsync(int userId, CancellationToken cancellationToken = default) =>
        ProjectSchedules(_context.StaffShiftSchedules.AsNoTracking().Where(x => x.StaffUserId == userId))
            .OrderBy(x => x.WorkDate)
            .ThenBy(x => x.StartTime)
            .ToListAsync(cancellationToken);

    public Task<List<StaffShiftScheduleDto>> GetAllAsync(CancellationToken cancellationToken = default) =>
        ProjectSchedules(_context.StaffShiftSchedules.AsNoTracking())
            .OrderBy(x => x.WorkDate)
            .ThenBy(x => x.StartTime)
            .ThenBy(x => x.StaffName)
            .ToListAsync(cancellationToken);

    public Task<List<StaffShiftAssigneeDto>> GetAssigneesAsync(CancellationToken cancellationToken = default) =>
        EligibleStaff(_context.Users.AsNoTracking())
            .OrderBy(x => x.FullName)
            .Select(x => new StaffShiftAssigneeDto
            {
                UserId = x.UserId,
                FullName = x.FullName,
                Username = x.Username,
                Roles = x.UserRoles.Select(role => role.Role.RoleName).ToList()
            })
            .ToListAsync(cancellationToken);

    public async Task<StaffShiftScheduleDto?> CreateMyScheduleAsync(
        int userId,
        CreateStaffShiftRequest request,
        CancellationToken cancellationToken = default)
    {
        ValidateWorkDate(request.WorkDate);
        ValidateTimeRange(request.StartTime, request.EndTime);

        var userIsEligible = await EligibleStaff(_context.Users)
            .AnyAsync(x => x.UserId == userId, cancellationToken);
        if (!userIsEligible)
            return null;

        await EnsureNoOverlapAsync(userId, request.WorkDate, request.StartTime, request.EndTime, null, cancellationToken);

        var schedule = new StaffShiftSchedule
        {
            StaffUserId = userId,
            WorkDate = request.WorkDate,
            StartTime = request.StartTime,
            EndTime = request.EndTime,
            StaffNote = Normalize(request.StaffNote),
            Status = Pending
        };
        _context.StaffShiftSchedules.Add(schedule);
        await _context.SaveChangesAsync(cancellationToken);
        return await GetByIdAsync(schedule.StaffShiftScheduleId, cancellationToken);
    }

    public async Task<StaffShiftScheduleDto> CreateAssignmentAsync(
        CreateStaffShiftAssignmentRequest request,
        CancellationToken cancellationToken = default)
    {
        ValidateWorkDate(request.WorkDate);
        ValidateTimeRange(request.StartTime, request.EndTime);
        await EnsureEligibleStaffAsync(request.StaffUserId, cancellationToken);
        await EnsureNoOverlapAsync(request.StaffUserId, request.WorkDate, request.StartTime, request.EndTime, null, cancellationToken);

        var schedule = new StaffShiftSchedule
        {
            StaffUserId = request.StaffUserId,
            WorkDate = request.WorkDate,
            StartTime = request.StartTime,
            EndTime = request.EndTime,
            WorkArea = RequiredTrimmed(request.WorkArea),
            TaskDetails = RequiredTrimmed(request.TaskDetails),
            StaffNote = Normalize(request.StaffNote),
            Status = Approved
        };
        _context.StaffShiftSchedules.Add(schedule);
        await _context.SaveChangesAsync(cancellationToken);
        return (await GetByIdAsync(schedule.StaffShiftScheduleId, cancellationToken))!;
    }

    public async Task<StaffShiftScheduleDto?> UpdateAsync(
        int id,
        UpdateStaffShiftRequest request,
        CancellationToken cancellationToken = default)
    {
        ValidateWorkDate(request.WorkDate);
        ValidateTimeRange(request.StartTime, request.EndTime);
        var schedule = await _context.StaffShiftSchedules
            .FirstOrDefaultAsync(x => x.StaffShiftScheduleId == id, cancellationToken);
        if (schedule == null)
            return null;

        await EnsureEligibleStaffAsync(request.StaffUserId, cancellationToken);
        await EnsureNoOverlapAsync(request.StaffUserId, request.WorkDate, request.StartTime, request.EndTime, id, cancellationToken);
        var workArea = Normalize(request.WorkArea);
        var taskDetails = Normalize(request.TaskDetails);
        if (schedule.Status == Approved)
        {
            workArea = RequiredTrimmed(workArea ?? string.Empty);
            taskDetails = RequiredTrimmed(taskDetails ?? string.Empty);
        }

        schedule.StaffUserId = request.StaffUserId;
        schedule.WorkDate = request.WorkDate;
        schedule.StartTime = request.StartTime;
        schedule.EndTime = request.EndTime;
        schedule.WorkArea = workArea;
        schedule.TaskDetails = taskDetails;
        schedule.StaffNote = Normalize(request.StaffNote);
        schedule.HrNote = Normalize(request.HrNote);

        await _context.SaveChangesAsync(cancellationToken);
        return await GetByIdAsync(id, cancellationToken);
    }

    public async Task<StaffShiftScheduleDto?> ApproveAsync(
        int id,
        ApproveStaffShiftRequest request,
        CancellationToken cancellationToken = default)
    {
        ValidateWorkDate(request.WorkDate);
        ValidateTimeRange(request.StartTime, request.EndTime);
        var schedule = await _context.StaffShiftSchedules
            .FirstOrDefaultAsync(x => x.StaffShiftScheduleId == id, cancellationToken);
        if (schedule == null)
            return null;
        if (schedule.Status != Pending)
            throw new InvalidOperationException("Chỉ lịch đang chờ duyệt mới được phê duyệt.");

        await EnsureNoOverlapAsync(schedule.StaffUserId, request.WorkDate, request.StartTime, request.EndTime, id, cancellationToken);
        schedule.WorkDate = request.WorkDate;
        schedule.StartTime = request.StartTime;
        schedule.EndTime = request.EndTime;
        schedule.WorkArea = RequiredTrimmed(request.WorkArea);
        schedule.TaskDetails = RequiredTrimmed(request.TaskDetails);
        schedule.HrNote = Normalize(request.HrNote);
        schedule.Status = Approved;

        await _context.SaveChangesAsync(cancellationToken);
        return await GetByIdAsync(id, cancellationToken);
    }

    public async Task<StaffShiftScheduleDto?> RejectAsync(
        int id,
        string reason,
        CancellationToken cancellationToken = default)
    {
        var schedule = await _context.StaffShiftSchedules
            .FirstOrDefaultAsync(x => x.StaffShiftScheduleId == id, cancellationToken);
        if (schedule == null)
            return null;
        if (schedule.Status != Pending)
            throw new InvalidOperationException("Chỉ lịch đang chờ duyệt mới được từ chối.");
        if (string.IsNullOrWhiteSpace(reason))
            throw new InvalidOperationException("Vui lòng nhập lý do từ chối.");

        schedule.Status = "Rejected";
        schedule.HrNote = reason.Trim();
        await _context.SaveChangesAsync(cancellationToken);
        return await GetByIdAsync(id, cancellationToken);
    }

    public async Task<bool> CancelMyScheduleAsync(
        int userId,
        int id,
        CancellationToken cancellationToken = default)
    {
        var schedule = await _context.StaffShiftSchedules
            .FirstOrDefaultAsync(x => x.StaffShiftScheduleId == id && x.StaffUserId == userId, cancellationToken);
        if (schedule == null)
            return false;
        if (schedule.Status != Pending)
            throw new InvalidOperationException("Chỉ có thể hủy lịch đang chờ duyệt; vui lòng liên hệ phòng nhân sự để thay đổi lịch đã duyệt.");

        schedule.Status = "Cancelled";
        await _context.SaveChangesAsync(cancellationToken);
        return true;
    }

    public async Task<bool> DeleteAsync(int id, CancellationToken cancellationToken = default)
    {
        var schedule = await _context.StaffShiftSchedules
            .FirstOrDefaultAsync(x => x.StaffShiftScheduleId == id, cancellationToken);
        if (schedule == null)
            return false;

        _context.StaffShiftSchedules.Remove(schedule);
        await _context.SaveChangesAsync(cancellationToken);
        return true;
    }

    private Task<StaffShiftScheduleDto?> GetByIdAsync(int id, CancellationToken cancellationToken) =>
        ProjectSchedules(_context.StaffShiftSchedules.AsNoTracking().Where(x => x.StaffShiftScheduleId == id))
            .FirstOrDefaultAsync(cancellationToken);

    private static IQueryable<StaffShiftScheduleDto> ProjectSchedules(IQueryable<StaffShiftSchedule> schedules) =>
        schedules.Select(x => new StaffShiftScheduleDto
        {
            StaffShiftScheduleId = x.StaffShiftScheduleId,
            StaffUserId = x.StaffUserId,
            StaffName = x.StaffUser.FullName,
            Username = x.StaffUser.Username,
            Roles = x.StaffUser.UserRoles.Select(role => role.Role.RoleName).ToList(),
            WorkDate = x.WorkDate,
            StartTime = x.StartTime,
            EndTime = x.EndTime,
            WorkArea = x.WorkArea,
            TaskDetails = x.TaskDetails,
            StaffNote = x.StaffNote,
            HrNote = x.HrNote,
            Status = x.Status
        });

    private static IQueryable<User> EligibleStaff(IQueryable<User> users) =>
        users.Where(x =>
            x.IsActive &&
            x.UserRoles.Any(role => !ExcludedRoles.Contains(role.Role.RoleName)) &&
            !x.UserRoles.Any(role => ExcludedRoles.Contains(role.Role.RoleName)));

    private async Task EnsureEligibleStaffAsync(int userId, CancellationToken cancellationToken)
    {
        if (!await EligibleStaff(_context.Users).AnyAsync(x => x.UserId == userId, cancellationToken))
            throw new InvalidOperationException("Không tìm thấy nhân viên đang hoạt động hoặc tài khoản này không thuộc nhóm nhân viên được phân ca.");
    }

    private async Task EnsureNoOverlapAsync(
        int userId,
        DateOnly workDate,
        TimeSpan startTime,
        TimeSpan endTime,
        int? excludedScheduleId,
        CancellationToken cancellationToken)
    {
        var overlaps = await _context.StaffShiftSchedules.AnyAsync(x =>
            x.StaffUserId == userId &&
            x.WorkDate == workDate &&
            x.StaffShiftScheduleId != excludedScheduleId &&
            (x.Status == Pending || x.Status == Approved) &&
            startTime < x.EndTime &&
            endTime > x.StartTime,
            cancellationToken);
        if (overlaps)
            throw new InvalidOperationException("Nhân viên đã có lịch làm việc bị trùng trong khoảng thời gian này.");
    }

    private static void ValidateTimeRange(TimeSpan startTime, TimeSpan endTime)
    {
        if (startTime < TimeSpan.Zero || endTime > TimeSpan.FromDays(1) || startTime >= endTime)
            throw new InvalidOperationException("Giờ bắt đầu và kết thúc không hợp lệ.");
    }

    private static void ValidateWorkDate(DateOnly workDate)
    {
        if (workDate == default)
            throw new InvalidOperationException("Vui lòng chọn ngày làm việc.");
    }

    private static string RequiredTrimmed(string value)
    {
        if (string.IsNullOrWhiteSpace(value))
            throw new InvalidOperationException("Vui lòng nhập khu vực làm việc và chi tiết công việc.");
        return value.Trim();
    }

    private static string? Normalize(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}
