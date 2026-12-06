using backend.Authorization;
using backend.DTOs.Services;
using backend.Services.ServiceService;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace backend.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class ServicesController : ControllerBase
{
    private readonly IServiceService _serviceService;

    public ServicesController(
        IServiceService serviceService)
    {
        _serviceService = serviceService;
    }

    [HttpGet]
    [HasPermission(Permissions.ServicesView)]
    public async Task<IActionResult> GetAll()
    {
        var services =
            await _serviceService.GetAllAsync();

        return Ok(services);
    }

    [HttpGet("department/{departmentId:int}")]
    [HasPermission(Permissions.ServicesView)]
    public async Task<IActionResult> GetByDepartment(
        int departmentId)
    {
        var services =
            await _serviceService
                .GetByDepartmentAsync(departmentId);

        return Ok(services);
    }

    [HttpGet("{id:int}")]
    [HasPermission(Permissions.ServicesView)]
    public async Task<IActionResult> GetById(int id)
    {
        var service =
            await _serviceService.GetByIdAsync(id);

        if (service == null)
        {
            return NotFound(new
            {
                message = "Không tìm thấy dịch vụ."
            });
        }

        return Ok(service);
    }

    [HttpGet("manage")]
    [HasPermission(Permissions.ServicesManage)]
    public async Task<IActionResult> GetAllForManagement()
    {
        var services = await _serviceService.GetAllForManagementAsync();
        return Ok(services);
    }

    [HttpPost]
    [HasPermission(Permissions.ServicesManage)]
    public async Task<IActionResult> Create(CreateServiceDto dto)
    {
        try
        {
            var service = await _serviceService.CreateAsync(dto);
            return CreatedAtAction(nameof(GetById), new { id = service.ServiceId }, service);
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }

    [HttpPut("{id:int}")]
    [HasPermission(Permissions.ServicesManage)]
    public async Task<IActionResult> Update(int id, UpdateServiceDto dto)
    {
        try
        {
            var service = await _serviceService.UpdateAsync(id, dto);
            if (service == null)
                return NotFound(new { message = "Không tìm thấy dịch vụ." });

            return Ok(service);
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }

    [HttpDelete("{id:int}")]
    [HasPermission(Permissions.ServicesManage)]
    public async Task<IActionResult> Delete(int id)
    {
        var deleted = await _serviceService.DeleteAsync(id);
        if (!deleted)
            return NotFound(new { message = "Không tìm thấy dịch vụ." });

        return NoContent();
    }
}