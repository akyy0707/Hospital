namespace backend.Models;

public class Doctor
{
    public int DoctorId { get; set; }

    public int UserId { get; set; }

    public int DepartmentId { get; set; }

    public string DoctorCode { get; set; } = string.Empty;

    public string? Degree { get; set; }

    public string? Position { get; set; }

    public string? Specialization { get; set; }

    public int? ExperienceYears { get; set; }

    public string? Introduction { get; set; }

    public decimal? ConsultationFee { get; set; }

    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }

    // Navigation
    public User User { get; set; } = null!;

    public Department Department { get; set; } = null!;

    public ICollection<DoctorSchedule> DoctorSchedules { get; set; }
        = new List<DoctorSchedule>();

    public ICollection<Appointment> Appointments { get; set; }
        = new List<Appointment>();

    public ICollection<MedicalRecord> MedicalRecords { get; set; }
        = new List<MedicalRecord>();

    public ICollection<Prescription> Prescriptions { get; set; }
        = new List<Prescription>();
}