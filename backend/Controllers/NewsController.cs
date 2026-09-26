using backend.Models;
using backend.Services.NewsService;
using Microsoft.AspNetCore.Mvc;

namespace backend.Controllers;

[ApiController]
[Route("api/[controller]")]
public class NewsController : ControllerBase
{
    private readonly NewsService _service;

    public NewsController(NewsService service)
    {
        _service = service;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        return Ok(await _service.GetAllAsync());
    }

    [HttpGet("published")]
    public async Task<IActionResult> GetPublished()
    {
        return Ok(await _service.GetPublishedAsync());
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(int id)
    {
        var news = await _service.GetByIdAsync(id);

        if (news == null)
            return NotFound();

        return Ok(news);
    }

    [HttpPost]
    public async Task<IActionResult> Create(News news)
    {
        var created = await _service.CreateAsync(news);

        return CreatedAtAction(
            nameof(GetById),
            new { id = created.NewsId },
            created);
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> Update(int id, News news)
    {
        var success = await _service.UpdateAsync(id, news);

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