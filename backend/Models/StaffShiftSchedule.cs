namespace backend.Models;

public class StaffShiftSchedule
{
    public int StaffShiftScheduleId { get; set; }

    public int StaffUserId { get; set; }

    public DateOnly WorkDate { get; set; }

    public TimeSpan StartTime { get; set; }

    public TimeSpan EndTime { get; set; }

    public string? WorkArea { get; set; }

    public string? TaskDetails { get; set; }

    public string? StaffNote { get; set; }

    public string? HrNote { get; set; }

    public string Status { get; set; } = "Pending";

    public User StaffUser { get; set; } = null!;
}
