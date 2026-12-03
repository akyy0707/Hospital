using backend.Authorization;
using backend.DTOs.Appointment;
using backend.Services.AppointmentService;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace backend.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
[HasPermission(Permissions.SchedulesManage)]
public class AppointmentSlotsController : ControllerBase
{
    private readonly IAppointmentSlotService _service;

    public AppointmentSlotsController(IAppointmentSlotService service)
    {
        _service = service;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        return Ok(await _service.GetAllAsync());
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        var slot = await _service.GetByIdAsync(id);
        return slot == null
            ? NotFound(new { message = "Không tìm thấy appointment slot." })
            : Ok(slot);
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateAppointmentSlotDto dto)
    {
        try
        {
            var slot = await _service.CreateAsync(dto);
            return CreatedAtAction(nameof(GetById), new { id = slot.SlotId }, slot);
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(
        int id,
        [FromBody] UpdateAppointmentSlotDto dto)
    {
        try
        {
            var slot = await _service.UpdateAsync(id, dto);
            return slot == null
                ? NotFound(new { message = "Không tìm thấy appointment slot." })
                : Ok(slot);
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        try
        {
            var deleted = await _service.DeleteAsync(id);
            return deleted
                ? NoContent()
                : NotFound(new { message = "Không tìm thấy appointment slot." });
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }
}