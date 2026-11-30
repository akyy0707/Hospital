
using backend.Models;
using backend.Services.LabResultService;
using Microsoft.AspNetCore.Mvc;
using backend.DTOs.LabResults;

namespace backend.Controllers;

[ApiController]
[Route("api/[controller]")]
public class LabResultsController : ControllerBase
{
    private readonly LabResultService _service;

    public LabResultsController(LabResultService service)
    {
        _service = service;
    }

    // GET: api/LabResults
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        return Ok(await _service.GetAllAsync());
    }

    // GET: api/LabResults/patient/1
    [HttpGet("patient/{patientId}")]
    public async Task<IActionResult> GetByPatient(int patientId)
    {
        return Ok(await _service.GetByPatientIdAsync(patientId));
    }

    // GET: api/LabResults/1
    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(int id)
    {
        var result = await _service.GetByIdAsync(id);

        if (result == null)
            return NotFound();

        return Ok(result);
    }

    // POST: api/LabResults
    [HttpPost]
    public async Task<IActionResult> Create(CreateLabResultDto dto)
    {
        try
        {
            var result = await _service.CreateAsync(dto);

            return CreatedAtAction(
                nameof(GetById),
                new { id = result.LabResultId },
                result
            );
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
    }

    // PUT: api/LabResults/1
    [HttpPut("{id}")]
    public async Task<IActionResult> Update(
        int id,
        LabResult result)
    {
        if (result.MedicalRecordId == null)
            return BadRequest("MedicalRecordId là bắt buộc cho kết quả không gắn order.");

        var success = await _service.UpdateAsync(id, result);

        if (!success)
            return NotFound();

        return Ok(await _service.GetByIdAsync(id));
    }

    // DELETE: api/LabResults/1
    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(int id)
    {
        var success = await _service.DeleteAsync(id);

        if (!success)
            return NotFound();

        return NoContent();
    }
}
