using backend.Authorization;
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
    private readonly ClinicalAccessService _access;

    public PrescriptionsController(PrescriptionService service, ClinicalAccessService access)
    {
        _service = service;
        _access = access;
    }

    // POST api/prescriptions
    [HttpPost]
    [HasPermission(Permissions.PrescriptionsWrite)]
    public async Task<IActionResult> Create([FromBody] CreatePrescriptionDto dto)
    {
        var actor = await _access.GetActorAsync(User);
        if (actor == null) return Unauthorized();
        if (!await _access.CanWriteRecordAsync(actor, dto.MedicalRecordId)) return Forbid();

        var (success, error, data) = await _service.CreateAsync(dto);
        if (!success) return BadRequest(new { message = error });
        return CreatedAtAction(nameof(GetById), new { id = data!.PrescriptionId }, data);
    }

    // GET api/prescriptions/5
    [HttpGet("{id:int}")]
    [HasPermission(Permissions.ClinicalRead, Permissions.PharmacyDispense)]
    public async Task<IActionResult> GetById(int id)
    {
        var actor = await _access.GetActorAsync(User);
        if (actor == null) return Unauthorized();

        var prescription = await _service.GetByIdAsync(id);
        if (prescription == null) return NotFound(new { message = "Không tìm thấy đơn thuốc." });
        if (!await _access.CanReadPrescriptionAsync(actor, id)) return Forbid();
        return Ok(prescription);
    }

    // GET api/prescriptions/medicalrecord/10
    [HttpGet("medicalrecord/{medicalRecordId:int}")]
    [HasPermission(Permissions.ClinicalRead, Permissions.PharmacyDispense)]
    public async Task<IActionResult> GetByMedicalRecord(int medicalRecordId)
    {
        var actor = await _access.GetActorAsync(User);
        if (actor == null) return Unauthorized();
        if (!actor.IsPharmacist && !await _access.CanReadRecordAsync(actor, medicalRecordId)) return Forbid();

        return Ok(await _service.GetByMedicalRecordAsync(medicalRecordId));
    }

    // GET api/prescriptions/patient/3
    [HttpGet("patient/{patientId:int}")]
    [HasPermission(Permissions.ClinicalRead, Permissions.PharmacyDispense)]
    public async Task<IActionResult> GetByPatient(int patientId)
    {
        var actor = await _access.GetActorAsync(User);
        if (actor == null) return Unauthorized();
        if (!await _access.CanReadPatientAsync(actor, patientId)) return Forbid();

        return Ok(await _service.GetByPatientAsync(patientId));
    }

    // POST api/prescriptions/5/items
    [HttpPost("{id:int}/items")]
    [HasPermission(Permissions.PrescriptionsWrite)]
    public async Task<IActionResult> AddItem(int id, [FromBody] AddPrescriptionItemDto dto)
    {
        var actor = await _access.GetActorAsync(User);
        if (actor == null) return Unauthorized();
        if (!await _access.CanWritePrescriptionAsync(actor, id)) return Forbid();

        var (success, error, data) = await _service.AddItemAsync(id, dto);
        if (!success) return BadRequest(new { message = error });
        return Ok(data);
    }

    // PUT api/prescriptions/5/items/12
    [HttpPut("{id:int}/items/{itemId:int}")]
    [HasPermission(Permissions.PrescriptionsWrite)]
    public async Task<IActionResult> UpdateItem(int id, int itemId, [FromBody] UpdatePrescriptionItemDto dto)
    {
        var actor = await _access.GetActorAsync(User);
        if (actor == null) return Unauthorized();
        if (!await _access.CanWritePrescriptionAsync(actor, id)) return Forbid();

        var (success, error, data) = await _service.UpdateItemAsync(id, itemId, dto);
        if (!success) return BadRequest(new { message = error });
        return Ok(data);
    }

    // DELETE api/prescriptions/5/items/12
    [HttpDelete("{id:int}/items/{itemId:int}")]
    [HasPermission(Permissions.PrescriptionsWrite)]
    public async Task<IActionResult> RemoveItem(int id, int itemId)
    {
        var actor = await _access.GetActorAsync(User);
        if (actor == null) return Unauthorized();
        if (!await _access.CanWritePrescriptionAsync(actor, id)) return Forbid();

        var (success, error, data) = await _service.RemoveItemAsync(id, itemId);
        if (!success) return BadRequest(new { message = error });
        return Ok(data);
    }
}
