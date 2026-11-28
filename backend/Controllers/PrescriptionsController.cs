using backend.Dtos;
using backend.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace backend.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class PrescriptionsController : ControllerBase
{
    private readonly PrescriptionService _service;

    public PrescriptionsController(PrescriptionService service)
    {
        _service = service;
    }

    // POST api/prescriptions
    // Tạo đơn thuốc mới (kèm danh sách thuốc)
    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreatePrescriptionDto dto)
    {
        var (success, error, data) = await _service.CreateAsync(dto);
        if (!success) return BadRequest(new { message = error });

        return CreatedAtAction(nameof(GetById), new { id = data!.PrescriptionId }, data);
    }

    // GET api/prescriptions/5
    // Xem chi tiết đơn thuốc
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        var prescription = await _service.GetByIdAsync(id);
        if (prescription == null) return NotFound(new { message = "Không tìm thấy đơn thuốc." });

        return Ok(prescription);
    }

    // GET api/prescriptions/medicalrecord/10
    // Xem đơn thuốc theo bệnh án
    [HttpGet("medicalrecord/{medicalRecordId:int}")]
    public async Task<IActionResult> GetByMedicalRecord(int medicalRecordId)
    {
        var prescriptions = await _service.GetByMedicalRecordAsync(medicalRecordId);
        return Ok(prescriptions);
    }

    // GET api/prescriptions/patient/3
    // Xem đơn thuốc theo bệnh nhân
    [HttpGet("patient/{patientId:int}")]
    public async Task<IActionResult> GetByPatient(int patientId)
    {
        var prescriptions = await _service.GetByPatientAsync(patientId);
        return Ok(prescriptions);
    }

    // POST api/prescriptions/5/items
    // Thêm 1 thuốc vào đơn đã có
    [HttpPost("{id:int}/items")]
    public async Task<IActionResult> AddItem(int id, [FromBody] AddPrescriptionItemDto dto)
    {
        var (success, error, data) = await _service.AddItemAsync(id, dto);
        if (!success) return BadRequest(new { message = error });

        return Ok(data);
    }

    // PUT api/prescriptions/5/items/12
    // Cập nhật số lượng / liều dùng của 1 dòng thuốc
    [HttpPut("{id:int}/items/{itemId:int}")]
    public async Task<IActionResult> UpdateItem(int id, int itemId, [FromBody] UpdatePrescriptionItemDto dto)
    {
        var (success, error, data) = await _service.UpdateItemAsync(id, itemId, dto);
        if (!success) return BadRequest(new { message = error });

        return Ok(data);
    }

    // DELETE api/prescriptions/5/items/12
    // Xóa 1 thuốc khỏi đơn
    [HttpDelete("{id:int}/items/{itemId:int}")]
    public async Task<IActionResult> RemoveItem(int id, int itemId)
    {
        var (success, error, data) = await _service.RemoveItemAsync(id, itemId);
        if (!success) return BadRequest(new { message = error });

        return Ok(data);
    }
}
