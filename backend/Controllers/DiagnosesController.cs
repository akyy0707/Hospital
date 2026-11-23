using backend.Dtos;
using backend.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace backend.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class DiagnosesController : ControllerBase
{
    private readonly DiagnosisService _service;

    public DiagnosesController(DiagnosisService service)
    {
        _service = service;
    }

    // POST api/diagnoses
    // Tạo chẩn đoán cho 1 bệnh án
    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateDiagnosisDto dto)
    {
        var (success, error, data) = await _service.CreateAsync(dto);
        if (!success) return BadRequest(new { message = error });

        return CreatedAtAction(nameof(GetById), new { id = data!.DiagnosisId }, data);
    }

    // GET api/diagnoses/5
    // Xem 1 chẩn đoán
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        var diagnosis = await _service.GetByIdAsync(id);
        if (diagnosis == null) return NotFound(new { message = "Không tìm thấy chẩn đoán." });

        return Ok(diagnosis);
    }

    // PUT api/diagnoses/5
    // Cập nhật chẩn đoán
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, [FromBody] UpdateDiagnosisDto dto)
    {
        var (success, error, data) = await _service.UpdateAsync(id, dto);
        if (!success) return BadRequest(new { message = error });

        return Ok(data);
    }

    // GET api/diagnoses/medicalrecord/10
    // Xem toàn bộ chẩn đoán của 1 bệnh án
    [HttpGet("medicalrecord/{medicalRecordId:int}")]
    public async Task<IActionResult> GetByMedicalRecord(int medicalRecordId)
    {
        var diagnoses = await _service.GetByMedicalRecordAsync(medicalRecordId);
        return Ok(diagnoses);
    }

    // DELETE api/diagnoses/5
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var success = await _service.DeleteAsync(id);
        if (!success) return NotFound(new { message = "Không tìm thấy chẩn đoán." });

        return NoContent();
    }
}
