using System.Security.Claims;
using backend.DTOs.Appointment;
using backend.Services.AppointmentService;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace backend.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class AppointmentsController : ControllerBase
{
    private readonly IAppointmentService _appointmentService;

    public AppointmentsController(
        IAppointmentService appointmentService)
    {
        _appointmentService = appointmentService;
    }


    // =========================================================
    // GET: api/appointments/my
    // =========================================================
    [HttpGet("my")]
    public async Task<IActionResult> GetMyAppointments()
    {
        var userId = GetCurrentUserId();

        if (userId == null)
        {
            return Unauthorized(new
            {
                message = "Không xác định được người dùng."
            });
        }

        var appointments =
            await _appointmentService
                .GetMyAppointmentsAsync(userId.Value);

        return Ok(appointments);
    }

    [HttpGet("doctor/my")]
    [Authorize(Roles = "DOCTOR")]
    public async Task<IActionResult> GetDoctorAppointments()
    {
        var userId = GetCurrentUserId();
        if (userId == null)
        {
            return Unauthorized(new { message = "Không xác định được người dùng." });
        }

        return Ok(await _appointmentService.GetDoctorAppointmentsAsync(userId.Value));
    }

    [HttpGet("doctor/my/patients")]
    [Authorize(Roles = "DOCTOR")]
    public async Task<IActionResult> GetDoctorPatients()
    {
        var userId = GetCurrentUserId();
        if (userId == null)
        {
            return Unauthorized(new { message = "Không xác định được người dùng." });
        }

        return Ok(await _appointmentService.GetDoctorPatientsAsync(userId.Value));
    }


    // =========================================================
    // GET: api/appointments/{id}
    // =========================================================
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetAppointment(
        int id)
    {
        var userId = GetCurrentUserId();

        if (userId == null)
        {
            return Unauthorized(new
            {
                message = "Không xác định được người dùng."
            });
        }

        var appointment =
            await _appointmentService
                .GetAppointmentByIdAsync(
                    userId.Value,
                    id);

        if (appointment == null)
        {
            return NotFound(new
            {
                message = "Không tìm thấy lịch khám."
            });
        }

        return Ok(appointment);
    }


    // =========================================================
    // GET:
    // api/appointments/available-slots
    // =========================================================
    [HttpGet("available-slots")]
    public async Task<IActionResult> GetAvailableSlots(
        [FromQuery] int doctorId,
        [FromQuery] DateTime date)
    {
        var slots =
            await _appointmentService
                .GetAvailableSlotsAsync(
                    doctorId,
                    date);

        return Ok(slots);
    }

    [HttpGet("auto-available-slots")]
    public async Task<IActionResult> GetAutoAvailableSlots(
        [FromQuery] int departmentId,
        [FromQuery] DateTime date,
        [FromQuery] int? serviceId)
    {
        try
        {
            var slots = await _appointmentService.GetAutoAvailableSlotsAsync(
                departmentId,
                serviceId,
                date);
            return Ok(slots);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }


    // =========================================================
    // POST: api/appointments
    // =========================================================
    [HttpPost]
    public async Task<IActionResult> CreateAppointment(
        [FromBody] CreateAppointmentDto dto)
    {
        var userId = GetCurrentUserId();

        if (userId == null)
        {
            return Unauthorized(new
            {
                message = "Không xác định được người dùng."
            });
        }

        try
        {
            var appointment =
                await _appointmentService
                    .CreateAppointmentAsync(
                        userId.Value,
                        dto);

            if (appointment == null)
            {
                return NotFound(new
                {
                    message =
                        "Không tìm thấy hồ sơ bệnh nhân."
                });
            }

            return CreatedAtAction(
                nameof(GetAppointment),
                new
                {
                    id = appointment.AppointmentId
                },
                new
                {
                    message =
                        "Đặt lịch khám thành công.",

                    data = appointment
                });
        }
        catch (Exception ex)
        {
            return BadRequest(new
            {
                message = ex.Message
            });
        }
    }

    [HttpPost("auto")]
    public async Task<IActionResult> CreateAutoAppointment(
        [FromBody] CreateAutoAppointmentDto dto)
    {
        var userId = GetCurrentUserId();
        if (userId == null)
        {
            return Unauthorized(new { message = "Không xác định được người dùng." });
        }

        try
        {
            var appointment = await _appointmentService.CreateAutoAppointmentAsync(
                userId.Value,
                dto);

            if (appointment == null)
            {
                return NotFound(new { message = "Không tìm thấy hồ sơ bệnh nhân." });
            }

            return CreatedAtAction(
                nameof(GetAppointment),
                new { id = appointment.AppointmentId },
                new
                {
                    message = "Đặt lịch thành công. Bác sĩ phù hợp đã được tự động phân công.",
                    data = appointment
                });
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }


    // =========================================================
    // PUT: api/appointments/{id}/cancel
    // =========================================================
    [HttpPut("{id:int}/cancel")]
    public async Task<IActionResult> CancelAppointment(
        int id)
    {
        var userId = GetCurrentUserId();

        if (userId == null)
        {
            return Unauthorized(new
            {
                message = "Không xác định được người dùng."
            });
        }

        try
        {
            var result =
                await _appointmentService
                    .CancelAppointmentAsync(
                        userId.Value,
                        id);

            if (!result)
            {
                return NotFound(new
                {
                    message =
                        "Không tìm thấy lịch khám hoặc lịch đã được hủy."
                });
            }

            return Ok(new
            {
                message =
                    "Hủy lịch khám thành công."
            });
        }
        catch (Exception ex)
        {
            return BadRequest(new
            {
                message = ex.Message
            });
        }
    }


    // =========================================================
    // GET USER ID FROM JWT
    // =========================================================
    private int? GetCurrentUserId()
    {
        var userIdClaim =
            User.FindFirst(
                ClaimTypes.NameIdentifier);

        if (userIdClaim == null)
        {
            return null;
        }

        if (!int.TryParse(
                userIdClaim.Value,
                out var userId))
        {
            return null;
        }

        return userId;
    }
}