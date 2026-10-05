namespace backend.Services.AppointmentService;

public interface IAppointmentSlotGenerationService
{
    Task EnsureRollingWindowAsync(int? doctorId = null);
}
