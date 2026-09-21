namespace backend.Models;

public class Department
{
    public int DepartmentId { get; set; }

    public string DepartmentName { get; set; } = string.Empty;

    public string? Description { get; set; }

    public string? ImageUrl { get; set; }

    public bool IsActive { get; set; } = true;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }

    // Navigation
    public ICollection<Doctor> Doctors { get; set; }
        = new List<Doctor>();

    public ICollection<Service> Services { get; set; }
        = new List<Service>();

    public ICollection<Appointment> Appointments { get; set; }
        = new List<Appointment>();
}