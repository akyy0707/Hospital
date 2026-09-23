using System.ComponentModel.DataAnnotations;

namespace backend.DTOs.Departments;

public class UpdateDepartmentDto
{
    [Required]
    [StringLength(100)]
    public string DepartmentName { get; set; } = string.Empty;

    [StringLength(500)]
    public string? Description { get; set; }

    public string? ImageUrl { get; set; }

    public bool IsActive { get; set; }
}