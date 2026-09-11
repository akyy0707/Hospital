namespace backend.Models;

public class Service
{
    public int ServiceId { get; set; }

    public int DepartmentId { get; set; }

    public string ServiceName { get; set; } = string.Empty;

    public string? Description { get; set; }

    public decimal Price { get; set; }

    public int? DurationMinutes { get; set; }

    public bool IsActive { get; set; } = true;

    // Navigation
    public Department Department { get; set; } = null!;

    public ICollection<Appointment> Appointments { get; set; }
        = new List<Appointment>();
}