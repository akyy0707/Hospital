using System.ComponentModel.DataAnnotations;

namespace backend.DTOs.StaffSchedules;

public sealed class CreateStaffShiftRequest
{
    [Required]
    public DateOnly WorkDate { get; init; }

    [Required]
    public TimeSpan StartTime { get; init; }

    [Required]
    public TimeSpan EndTime { get; init; }

    [StringLength(500)]
    public string? StaffNote { get; init; }
}

public sealed class CreateStaffShiftAssignmentRequest
{
    [Range(1, int.MaxValue)]
    public int StaffUserId { get; init; }

    [Required]
    public DateOnly WorkDate { get; init; }

    [Required]
    public TimeSpan StartTime { get; init; }

    [Required]
    public TimeSpan EndTime { get; init; }

    [Required, StringLength(150)]
    public string WorkArea { get; init; } = string.Empty;

    [Required, StringLength(1000)]
    public string TaskDetails { get; init; } = string.Empty;

    [StringLength(500)]
    public string? StaffNote { get; init; }
}

public sealed class UpdateStaffShiftRequest
{
    [Range(1, int.MaxValue)]
    public int StaffUserId { get; init; }

    [Required]
    public DateOnly WorkDate { get; init; }

    [Required]
    public TimeSpan StartTime { get; init; }

    [Required]
    public TimeSpan EndTime { get; init; }

    [StringLength(150)]
    public string? WorkArea { get; init; }

    [StringLength(1000)]
    public string? TaskDetails { get; init; }

    [StringLength(500)]
    public string? StaffNote { get; init; }

    [StringLength(500)]
    public string? HrNote { get; init; }
}

public sealed class ApproveStaffShiftRequest
{
    [Required]
    public DateOnly WorkDate { get; init; }

    [Required]
    public TimeSpan StartTime { get; init; }

    [Required]
    public TimeSpan EndTime { get; init; }

    [Required, StringLength(150)]
    public string WorkArea { get; init; } = string.Empty;

    [Required, StringLength(1000)]
    public string TaskDetails { get; init; } = string.Empty;

    [StringLength(500)]
    public string? HrNote { get; init; }
}

public sealed class RejectStaffShiftRequest
{
    [Required, StringLength(500)]
    public string Reason { get; init; } = string.Empty;
}

public sealed class StaffShiftScheduleDto
{
    public int StaffShiftScheduleId { get; init; }
    public int StaffUserId { get; init; }
    public string StaffName { get; init; } = string.Empty;
    public string Username { get; init; } = string.Empty;
    public List<string> Roles { get; init; } = [];
    public DateOnly WorkDate { get; init; }
    public TimeSpan StartTime { get; init; }
    public TimeSpan EndTime { get; init; }
    public string? WorkArea { get; init; }
    public string? TaskDetails { get; init; }
    public string? StaffNote { get; init; }
    public string? HrNote { get; init; }
    public string Status { get; init; } = "Pending";
}

public sealed class StaffShiftAssigneeDto
{
    public int UserId { get; init; }
    public string FullName { get; init; } = string.Empty;
    public string Username { get; init; } = string.Empty;
    public List<string> Roles { get; init; } = [];
}
