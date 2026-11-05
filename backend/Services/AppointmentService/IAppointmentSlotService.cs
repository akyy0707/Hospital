using backend.DTOs.Appointment;

namespace backend.Services.AppointmentService;

public interface IAppointmentSlotService
{
    Task<List<AppointmentSlotDto>> GetAllAsync();

    Task<AppointmentSlotDto?> GetByIdAsync(int id);

    Task<AppointmentSlotDto> CreateAsync(CreateAppointmentSlotDto dto);

    Task<AppointmentSlotDto?> UpdateAsync(int id, UpdateAppointmentSlotDto dto);

    Task<bool> DeleteAsync(int id);
}