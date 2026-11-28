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

    public MedicalRecordsController(MedicalRecordService service)
    {
        _service = service;
    }

    // POST api/medicalrecords
    // Tạo bệnh án mới (bác sĩ tạo khi bệnh nhân đến khám theo lịch hẹn)
    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateMedicalRecordDto dto)
    {
        var (success, error, data) = await _service.CreateAsync(dto);
        if (!success) return BadRequest(new { message = error });

        return CreatedAtAction(nameof(GetById), new { id = data!.MedicalRecordId }, data);
    }

    // GET api/medicalrecords/5
    // Xem chi tiết 1 bệnh án
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        var record = await _service.GetByIdAsync(id);
        if (record == null) return NotFound(new { message = "Không tìm thấy bệnh án." });

        return Ok(record);
    }

    // PUT api/medicalrecords/5
    // Cập nhật bệnh án
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, [FromBody] UpdateMedicalRecordDto dto)
    {
        var (success, error, data) = await _service.UpdateAsync(id, dto);
        if (!success) return NotFound(new { message = error });

        return Ok(data);
    }

    // GET api/medicalrecords/patient/3
    // Xem lịch sử bệnh án của 1 bệnh nhân
    [HttpGet("patient/{patientId:int}")]
    public async Task<IActionResult> GetByPatient(int patientId)
    {
        var records = await _service.GetHistoryByPatientAsync(patientId);
        return Ok(records);
    }

    // GET api/medicalrecords/doctor/2
    // Xem danh sách bệnh án mà 1 bác sĩ đã tạo
    [HttpGet("doctor/{doctorId:int}")]
    public async Task<IActionResult> GetByDoctor(int doctorId)
    {
        var records = await _service.GetByDoctorAsync(doctorId);
        return Ok(records);
    }
}
