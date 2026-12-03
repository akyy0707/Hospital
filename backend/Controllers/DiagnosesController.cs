using backend.Authorization;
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
    private readonly ClinicalAccessService _access;

    public DiagnosesController(DiagnosisService service, ClinicalAccessService access)
    {
        _service = service;
        _access = access;
    }

    // POST api/diagnoses
    [HttpPost]
    [HasPermission(Permissions.ClinicalWrite)]
    public async Task<IActionResult> Create([FromBody] CreateDiagnosisDto dto)
    {
        var actor = await _access.GetActorAsync(User);
        if (actor == null) return Unauthorized();
        if (!await _access.CanWriteRecordAsync(actor, dto.MedicalRecordId)) return Forbid();

        var (success, error, data) = await _service.CreateAsync(dto);
        if (!success) return BadRequest(new { message = error });
        return CreatedAtAction(nameof(GetById), new { id = data!.DiagnosisId }, data);
    }

    // GET api/diagnoses/5
    [HttpGet("{id:int}")]
    [HasPermission(Permissions.ClinicalRead)]
    public async Task<IActionResult> GetById(int id)
    {
        var actor = await _access.GetActorAsync(User);
        if (actor == null) return Unauthorized();

        var diagnosis = await _service.GetByIdAsync(id);
        if (diagnosis == null) return NotFound(new { message = "Không tìm thấy chẩn đoán." });
        if (!await _access.CanReadDiagnosisAsync(actor, id)) return Forbid();
        return Ok(diagnosis);
    }

    // PUT api/diagnoses/5
    [HttpPut("{id:int}")]
    [HasPermission(Permissions.ClinicalWrite)]
    public async Task<IActionResult> Update(int id, [FromBody] UpdateDiagnosisDto dto)
    {
        var actor = await _access.GetActorAsync(User);
        if (actor == null) return Unauthorized();
        if (!await _access.CanWriteDiagnosisAsync(actor, id)) return Forbid();

        var (success, error, data) = await _service.UpdateAsync(id, dto);
        if (!success) return BadRequest(new { message = error });
        return Ok(data);
    }

    // GET api/diagnoses/medicalrecord/10
    [HttpGet("medicalrecord/{medicalRecordId:int}")]
    [HasPermission(Permissions.ClinicalRead)]
    public async Task<IActionResult> GetByMedicalRecord(int medicalRecordId)
    {
        var actor = await _access.GetActorAsync(User);
        if (actor == null) return Unauthorized();
        if (!await _access.CanReadRecordAsync(actor, medicalRecordId)) return Forbid();

        return Ok(await _service.GetByMedicalRecordAsync(medicalRecordId));
    }

    // DELETE api/diagnoses/5
    [HttpDelete("{id:int}")]
    [HasPermission(Permissions.ClinicalWrite)]
    public async Task<IActionResult> Delete(int id)
    {
        var actor = await _access.GetActorAsync(User);
        if (actor == null) return Unauthorized();
        if (!await _access.CanWriteDiagnosisAsync(actor, id)) return Forbid();

        var success = await _service.DeleteAsync(id);
        if (!success) return NotFound(new { message = "Không tìm thấy chẩn đoán." });
        return NoContent();
    }
}
