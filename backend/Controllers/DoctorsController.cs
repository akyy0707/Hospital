using backend.Authorization;
using System.Security.Claims;
using backend.DTOs.Doctors;
using backend.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace backend.Controllers;

[ApiController]
[Route("api/[controller]")]
public class DoctorsController : ControllerBase
{
    private readonly IDoctorService _service;

    public DoctorsController(IDoctorService service)
    {
        _service = service;
    }


    // =========================================================
    // GET ALL
    // Có thể cho tất cả người dùng đã đăng nhập truy cập
    // =========================================================
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        return Ok(await _service.GetAllAsync());
    }

    [HttpGet("me")]
    [HasPermission(Permissions.DoctorWorkspace)]
    public async Task<IActionResult> GetMyProfile()
    {
        var userId = GetCurrentUserId();
        if (userId == null)
        {
            return Unauthorized(new { message = "Không xác định được người dùng." });
        }

        var profile = await _service.GetMyProfileAsync(userId.Value);
        return profile == null
            ? NotFound(new { message = "Không tìm thấy hồ sơ bác sĩ." })
            : Ok(profile);
    }

    [HttpPut("me")]
    [HasPermission(Permissions.DoctorWorkspace)]
    public async Task<IActionResult> UpdateMyProfile(
        [FromBody] UpdateDoctorProfileDto dto)
    {
        var userId = GetCurrentUserId();
        if (userId == null)
        {
            return Unauthorized(new { message = "Không xác định được người dùng." });
        }

        var profile = await _service.UpdateMyProfileAsync(userId.Value, dto);
        return profile == null
            ? NotFound(new { message = "Không tìm thấy hồ sơ bác sĩ." })
            : Ok(profile);
    }


    // =========================================================
    // GET BY ID
    // =========================================================
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        var result = await _service.GetByIdAsync(id);

        if (result == null)
        {
            return NotFound(new
            {
                message = "Doctor not found."
            });
        }

        return Ok(result);
    }


    // =========================================================
    // CREATE DOCTOR
    // Chỉ ADMIN được tạo tài khoản + Doctor
    // =========================================================
    [HttpPost]
    [HasPermission(Permissions.CatalogManage)]
    public async Task<IActionResult> Create(
        [FromBody] CreateDoctorDto dto)
    {
        try
        {
            var result = await _service.CreateAsync(dto);

            return CreatedAtAction(
                nameof(GetById),
                new { id = result.DoctorId },
                result);
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new
            {
                message = ex.Message
            });
        }
    }


    // =========================================================
    // UPDATE DOCTOR
    // Chỉ cập nhật thông tin Doctor
    // Không đổi User / Role
    // =========================================================
    [HttpPut("{id:int}")]
    [HasPermission(Permissions.CatalogManage)]
    public async Task<IActionResult> Update(
        int id,
        [FromBody] UpdateDoctorDto dto)
    {
        try
        {
            var result = await _service.UpdateAsync(id, dto);

            if (result == null)
            {
                return NotFound(new
                {
                    message = "Doctor not found."
                });
            }

            return Ok(result);
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new
            {
                message = ex.Message
            });
        }
    }


    // =========================================================
    // DELETE DOCTOR
    // Chỉ ADMIN
    // =========================================================
    [HttpDelete("{id:int}")]
    [HasPermission(Permissions.CatalogManage)]
    public async Task<IActionResult> Delete(int id)
    {
        try
        {
            var deleted = await _service.DeleteAsync(id);

            if (!deleted)
            {
                return NotFound(new
                {
                    message = "Doctor not found."
                });
            }

            return NoContent();
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new
            {
                message = ex.Message
            });
        }
    }

    private int? GetCurrentUserId()
    {
        var value = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return int.TryParse(value, out var userId) ? userId : null;
    }
}