using backend.Authorization;
using backend.Dtos;
using backend.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace backend.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class MedicalRecordsController : ControllerBase
{
    private readonly MedicalRecordService _service;
    private readonly ClinicalAccessService _access;

    public MedicalRecordsController(MedicalRecordService service, ClinicalAccessService access)
    {
        _service = service;
        _access = access;
    }

    [HttpGet("lookup")]
    [HasPermission(Permissions.ClinicalReadAll, Permissions.DoctorWorkspace)]
    public async Task<IActionResult> SearchLookup(
        [FromQuery] string? type,
        [FromQuery] string? name,
        CancellationToken cancellationToken)
    {
        var normalizedName = name?.Trim();
        if (string.IsNullOrEmpty(normalizedName) || normalizedName.Length < 2)
            return BadRequest(new { message = "Nhập ít nhất 2 ký tự để tìm kiếm." });

        var actor = await _access.GetActorAsync(User);
        if (actor == null) return Unauthorized();

        var matches = type?.Trim().ToLowerInvariant() switch
        {
            "patient" => await _service.SearchPatientsAsync(normalizedName, actor, cancellationToken),
            "doctor" => await _service.SearchDoctorsAsync(normalizedName, actor, cancellationToken),
            _ => null
        };

        return matches == null
            ? BadRequest(new { message = "Loại tra cứu không hợp lệ." })
            : Ok(matches);
    }

    // POST api/medicalrecords
    // Chỉ bác sĩ của lịch hẹn mới được tạo bệnh án.
    [HttpPost]
    [HasPermission(Permissions.ClinicalWrite)]
    public async Task<IActionResult> Create([FromBody] CreateMedicalRecordDto dto)
    {
        var actor = await _access.GetActorAsync(User);
        if (actor == null) return Unauthorized();
        if (!await _access.CanWriteAppointmentRecordAsync(actor, dto.AppointmentId)) return Forbid();

        var (success, error, data) = await _service.CreateAsync(dto);
        if (!success) return BadRequest(new { message = error });
        return CreatedAtAction(nameof(GetById), new { id = data!.MedicalRecordId }, data);
    }

    // GET api/medicalrecords/5
    [HttpGet("{id:int}")]
    [HasPermission(Permissions.ClinicalRead)]
    public async Task<IActionResult> GetById(int id)
    {
        var actor = await _access.GetActorAsync(User);
        if (actor == null) return Unauthorized();

        var record = await _service.GetByIdAsync(id);
        if (record == null) return NotFound(new { message = "Không tìm thấy bệnh án." });
        if (!await _access.CanReadRecordAsync(actor, id)) return Forbid();
        return Ok(record);
    }

    // PUT api/medicalrecords/5
    [HttpPut("{id:int}")]
    [HasPermission(Permissions.ClinicalWrite)]
    public async Task<IActionResult> Update(int id, [FromBody] UpdateMedicalRecordDto dto)
    {
        var actor = await _access.GetActorAsync(User);
        if (actor == null) return Unauthorized();
        if (!await _access.CanWriteRecordAsync(actor, id)) return Forbid();

        var (success, error, data) = await _service.UpdateAsync(id, dto);
        if (!success) return BadRequest(new { message = error });
        return Ok(data);
    }

    // GET api/medicalrecords/patient/3
    [HttpGet("patient/{patientId:int}")]
    [HasPermission(Permissions.ClinicalRead)]
    public async Task<IActionResult> GetByPatient(int patientId)
    {
        var actor = await _access.GetActorAsync(User);
        if (actor == null) return Unauthorized();
        if (!await _access.CanReadPatientAsync(actor, patientId)) return Forbid();

        var records = await _service.GetHistoryByPatientAsync(patientId);
        // Bác sĩ chỉ thấy bệnh án của chính mình; bệnh nhân/admin thấy toàn bộ.
        if (actor.DoctorId != null && !actor.IsAdmin)
            records = records.Where(r => r.DoctorId == actor.DoctorId).ToList();
        return Ok(records);
    }

    // GET api/medicalrecords/doctor/2
    [HttpGet("doctor/{doctorId:int}")]
    [HasPermission(Permissions.ClinicalReadAll, Permissions.DoctorWorkspace)]
    public async Task<IActionResult> GetByDoctor(int doctorId)
    {
        var actor = await _access.GetActorAsync(User);
        if (actor == null) return Unauthorized();
        if (!actor.IsAdmin && actor.DoctorId != doctorId) return Forbid();

        return Ok(await _service.GetByDoctorAsync(doctorId));
    }
}
