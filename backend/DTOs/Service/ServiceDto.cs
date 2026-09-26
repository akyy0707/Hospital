namespace backend.DTOs.Services;

public class ServiceDto
{
    public int ServiceId { get; set; }

    public int DepartmentId { get; set; }

    public string ServiceName { get; set; } = string.Empty;

    public string? Description { get; set; }

    public decimal Price { get; set; }

    public int? DurationMinutes { get; set; }

    public bool IsActive { get; set; }

    public string DepartmentName { get; set; } = string.Empty;
}