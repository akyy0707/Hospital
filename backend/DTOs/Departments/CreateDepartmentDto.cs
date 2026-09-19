using System.ComponentModel.DataAnnotations;

namespace backend.DTOs.Departments;

public class CreateDepartmentDto
{
    [Required]
    [StringLength(100)]
    public string DepartmentName { get; set; } = string.Empty;

    [StringLength(500)]
    public string? Description { get; set; }

    public string? ImageUrl { get; set; }
}