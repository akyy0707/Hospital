namespace backend.DTOs;

public class EncounterQrDto
{
    public int EncounterId { get; set; }
    public int AppointmentId { get; set; }
    public string AppointmentCode { get; set; } = string.Empty;
    public string QrToken { get; set; } = string.Empty;
    public DateTime ExpiresAt { get; set; }
}

public class ResolveEncounterQrDto
{
    public int EncounterId { get; set; }
    public int AppointmentId { get; set; }
    public string AppointmentCode { get; set; } = string.Empty;
    public int PatientId { get; set; }
    public string PatientName { get; set; } = string.Empty;
    public int DoctorId { get; set; }
    public string DoctorName { get; set; } = string.Empty;
    public string DepartmentName { get; set; } = string.Empty;
    public string EncounterStatus { get; set; } = string.Empty;
}

public class ResolveEncounterQrRequest
{
    public string Token { get; set; } = string.Empty;
}
