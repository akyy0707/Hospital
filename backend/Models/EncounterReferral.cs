namespace backend.Models;

public class EncounterReferral
{
    public int EncounterReferralId { get; set; }
    public int EncounterId { get; set; }
    public int FromDepartmentId { get; set; }
    public int ToDepartmentId { get; set; }
    public int FromDoctorId { get; set; }
    public int ToDoctorId { get; set; }
    public int CreatedByUserId { get; set; }
    public string Reason { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public Encounter Encounter { get; set; } = null!;
    public Department FromDepartment { get; set; } = null!;
    public Department ToDepartment { get; set; } = null!;
    public Doctor FromDoctor { get; set; } = null!;
    public Doctor ToDoctor { get; set; } = null!;
    public User CreatedByUser { get; set; } = null!;
}
