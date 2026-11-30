using backend.Models;
using backend.Services.ImagingResultService;
using Microsoft.AspNetCore.Mvc;

namespace backend.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ImagingResultsController : ControllerBase
{
    private readonly ImagingResultService _service;

    public ImagingResultsController(ImagingResultService service)
    {
        _service = service;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        return Ok(await _service.GetAllAsync());
    }

    [HttpGet("patient/{patientId}")]
    public async Task<IActionResult> GetByPatient(int patientId)
    {
        return Ok(await _service.GetByPatientIdAsync(patientId));
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(int id)
    {
        var result = await _service.GetByIdAsync(id);

        if (result == null)
            return NotFound();

        return Ok(result);
    }

    [HttpPost]
    public async Task<IActionResult> Create(ImagingResult result)
    {
        if (result.MedicalRecordId == null)
            return BadRequest("MedicalRecordId là bắt buộc cho kết quả không gắn order.");

        var created = await _service.CreateAsync(result);

        return CreatedAtAction(
            nameof(GetById),
            new { id = created.ImagingResultId },
            created);
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> Update(
        int id,
        ImagingResult result)
    {
        if (result.MedicalRecordId == null)
            return BadRequest("MedicalRecordId là bắt buộc cho kết quả không gắn order.");

        var success = await _service.UpdateAsync(id, result);

        if (!success)
            return NotFound();

        return Ok(await _service.GetByIdAsync(id));
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(int id)
    {
        var success = await _service.DeleteAsync(id);

        if (!success)
            return NotFound();

        return NoContent();
    }
}