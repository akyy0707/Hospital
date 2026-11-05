namespace backend.DTOs.Doctors;

public class CreateDoctorDto
{
    // Account
    public string Username { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;

    // User information
    public string FullName { get; set; } = string.Empty;

    // Doctor information
    public int DepartmentId { get; set; }
    public string DoctorCode { get; set; } = string.Empty;
    public string? Degree { get; set; }
    public string? Position { get; set; }
    public string? Specialization { get; set; }
    public int ExperienceYears { get; set; }
    public string? Introduction { get; set; }
    public decimal ConsultationFee { get; set; }
    public bool IsActive { get; set; } = true;
}