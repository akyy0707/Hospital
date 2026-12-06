using System.ComponentModel.DataAnnotations;

namespace backend.DTOs.Services;

public class UpdateServiceDto
{
    [Range(1, int.MaxValue)]
    public int DepartmentId { get; set; }

    [Required]
    [StringLength(200)]
    public string ServiceName { get; set; } = string.Empty;

    [StringLength(1000)]
    public string? Description { get; set; }

    [Range(typeof(decimal), "0", "9999999999999999")]
    public decimal Price { get; set; }

    [Range(1, 1440)]
    public int? DurationMinutes { get; set; }

    public bool IsActive { get; set; }
}
