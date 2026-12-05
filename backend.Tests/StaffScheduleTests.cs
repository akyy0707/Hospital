using backend.DTOs.StaffSchedules;
using backend.Services.StaffScheduleService;

namespace backend.Tests;

public class StaffScheduleTests
{
    private static (TestDb Db, StaffScheduleService Service) Setup()
    {
        var db = new TestDb();
        db.AddUser(1, "HR_MANAGER", "Nhân sự");
        db.AddUser(2, "NURSE", "Điều dưỡng");
        db.AddUser(3, "DOCTOR", "Bác sĩ");
        db.AddUser(4, "PATIENT", "Bệnh nhân");
        return (db, new StaffScheduleService(db.Context));
    }

    private static DateOnly NextWorkDate() => DateOnly.FromDateTime(DateTime.Today.AddDays(1));

    [Fact]
    public async Task Staff_can_register_view_own_schedule_and_see_assignment_after_approval()
    {
        var (db, service) = Setup();
        using var _ = db;
        var request = new CreateStaffShiftRequest
        {
            WorkDate = NextWorkDate(),
            StartTime = TimeSpan.FromHours(8),
            EndTime = TimeSpan.FromHours(16),
            StaffNote = "Ưu tiên ca sáng"
        };

        var registered = await service.CreateMyScheduleAsync(2, request);
        Assert.NotNull(registered);
        Assert.Equal("Pending", registered.Status);
        Assert.Null(registered.WorkArea);
        Assert.Single(await service.GetMySchedulesAsync(2));
        Assert.Empty(await service.GetMySchedulesAsync(3));

        var approved = await service.ApproveAsync(registered.StaffShiftScheduleId, new ApproveStaffShiftRequest
        {
            WorkDate = request.WorkDate,
            StartTime = request.StartTime,
            EndTime = request.EndTime,
            WorkArea = "Khoa Nội - khu A",
            TaskDetails = "Theo dõi sinh hiệu và hỗ trợ bác sĩ",
            HrNote = "Có mặt trước 7:45"
        });

        Assert.NotNull(approved);
        Assert.Equal("Approved", approved.Status);
        Assert.Equal("Khoa Nội - khu A", approved.WorkArea);
        Assert.Equal("Theo dõi sinh hiệu và hỗ trợ bác sĩ", approved.TaskDetails);
        Assert.Equal("Có mặt trước 7:45", approved.HrNote);

        await Assert.ThrowsAsync<InvalidOperationException>(() => service.UpdateAsync(
            approved.StaffShiftScheduleId,
            new UpdateStaffShiftRequest
            {
                StaffUserId = 2,
                WorkDate = request.WorkDate,
                StartTime = request.StartTime,
                EndTime = request.EndTime
            }));
    }

    [Fact]
    public async Task HR_can_assign_doctor_and_overlapping_schedule_is_rejected()
    {
        var (db, service) = Setup();
        using var _ = db;
        var assignment = new CreateStaffShiftAssignmentRequest
        {
            StaffUserId = 3,
            WorkDate = NextWorkDate(),
            StartTime = TimeSpan.FromHours(8),
            EndTime = TimeSpan.FromHours(12),
            WorkArea = "Khoa Cấp cứu",
            TaskDetails = "Trực khu tiếp nhận"
        };

        var created = await service.CreateAssignmentAsync(assignment);
        Assert.Equal("Approved", created.Status);
        Assert.Equal(3, created.StaffUserId);
        Assert.Equal("Bác sĩ", created.StaffName);

        await Assert.ThrowsAsync<InvalidOperationException>(() => service.CreateAssignmentAsync(new CreateStaffShiftAssignmentRequest
        {
            StaffUserId = assignment.StaffUserId,
            WorkDate = assignment.WorkDate,
            StartTime = TimeSpan.FromHours(11),
            EndTime = TimeSpan.FromHours(14),
            WorkArea = assignment.WorkArea,
            TaskDetails = assignment.TaskDetails
        }));
    }

    [Fact]
    public async Task Patients_cannot_register_as_staff_and_cannot_cancel_another_staff_schedule()
    {
        var (db, service) = Setup();
        using var _ = db;
        var request = new CreateStaffShiftRequest
        {
            WorkDate = NextWorkDate(),
            StartTime = TimeSpan.FromHours(8),
            EndTime = TimeSpan.FromHours(12)
        };

        Assert.Null(await service.CreateMyScheduleAsync(4, request));
        var schedule = await service.CreateMyScheduleAsync(2, request);
        Assert.NotNull(schedule);
        Assert.False(await service.CancelMyScheduleAsync(3, schedule.StaffShiftScheduleId));
        Assert.True(await service.CancelMyScheduleAsync(2, schedule.StaffShiftScheduleId));
    }

    [Fact]
    public async Task Registration_rejects_missing_date_and_invalid_time_range()
    {
        var (db, service) = Setup();
        using var _ = db;

        await Assert.ThrowsAsync<InvalidOperationException>(() => service.CreateMyScheduleAsync(2, new CreateStaffShiftRequest
        {
            StartTime = TimeSpan.FromHours(8),
            EndTime = TimeSpan.FromHours(16)
        }));

        await Assert.ThrowsAsync<InvalidOperationException>(() => service.CreateMyScheduleAsync(2, new CreateStaffShiftRequest
        {
            WorkDate = NextWorkDate(),
            StartTime = TimeSpan.FromHours(16),
            EndTime = TimeSpan.FromHours(8)
        }));
    }
}
