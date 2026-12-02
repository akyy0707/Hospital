using backend.DTOs.Appointment;

namespace backend.Services.AppointmentService;

public interface IAppointmentService
{
    Task<List<AppointmentDto>> GetMyAppointmentsAsync(
        int userId);

    Task<List<DoctorAppointmentDto>> GetDoctorAppointmentsAsync(
        int userId);

    Task<List<DoctorPatientDto>> GetDoctorPatientsAsync(
        int userId);

    Task<AppointmentDetailDto?> GetAppointmentByIdAsync(
        int userId,
        int appointmentId);

    Task<List<AvailableSlotDto>> GetAvailableSlotsAsync(
        int doctorId,
        DateTime date);

    Task<List<AutoAvailableSlotDto>> GetAutoAvailableSlotsAsync(
        int departmentId,
        int? serviceId,
        DateTime date);

    Task<AppointmentDto?> CreateAppointmentAsync(
        int userId,
        CreateAppointmentDto dto);

    Task<AppointmentDto?> CreateAutoAppointmentAsync(
        int userId,
        CreateAutoAppointmentDto dto);

    Task<bool> CancelAppointmentAsync(
        int userId,
        int appointmentId);

    Task<bool> ConfirmAppointmentAsync(
        int userId,
        bool isStaff,
        int appointmentId);

    Task<List<ReceptionAppointmentDto>> GetAllAppointmentsAsync(
        DateTime? date,
        string? status);
}