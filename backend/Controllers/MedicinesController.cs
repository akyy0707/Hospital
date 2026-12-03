using backend.Authorization;
using backend.Dtos;
using backend.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace backend.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class MedicinesController : ControllerBase
{
    private readonly MedicineService _service;

    public MedicinesController(MedicineService service)
    {
        _service = service;
    }

    // GET api/medicines
    // GET api/medicines?keyword=paracetamol
    // GET api/medicines?onlyActive=true
    // Danh sách thuốc / tìm kiếm thuốc
    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] string? keyword, [FromQuery] bool onlyActive = true)
    {
        var medicines = await _service.GetAllAsync(keyword, onlyActive);
        return Ok(medicines);
    }

    // GET api/medicines/5
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        var medicine = await _service.GetByIdAsync(id);
        if (medicine == null) return NotFound(new { message = "Không tìm thấy thuốc." });

        return Ok(medicine);
    }

    // POST api/medicines
    // Thêm thuốc mới vào danh mục
    [HttpPost]
    [HasPermission(Permissions.MedicinesManage)]
    public async Task<IActionResult> Create([FromBody] CreateMedicineDto dto)
    {
        var (success, error, data) = await _service.CreateAsync(dto);
        if (!success) return BadRequest(new { message = error });

        return CreatedAtAction(nameof(GetById), new { id = data!.MedicineId }, data);
    }

    // PUT api/medicines/5
    // Sửa thông tin thuốc
    [HttpPut("{id:int}")]
    [HasPermission(Permissions.MedicinesManage)]
    public async Task<IActionResult> Update(int id, [FromBody] UpdateMedicineDto dto)
    {
        var (success, error, data) = await _service.UpdateAsync(id, dto);
        if (!success) return BadRequest(new { message = error });

        return Ok(data);
    }

    // DELETE api/medicines/5
    // Xóa thuốc (tự động chuyển thành ẩn nếu đã từng được kê đơn)
    [HttpDelete("{id:int}")]
    [HasPermission(Permissions.MedicinesManage)]
    public async Task<IActionResult> Delete(int id)
    {
        var (success, error) = await _service.DeleteAsync(id);
        if (!success) return NotFound(new { message = error });

        return NoContent();
    }
}

