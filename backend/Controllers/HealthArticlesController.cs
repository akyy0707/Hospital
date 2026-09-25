using backend.Models;
using backend.Services.HealthArticleService;
using Microsoft.AspNetCore.Mvc;

namespace backend.Controllers;

[ApiController]
[Route("api/[controller]")]
public class HealthArticlesController : ControllerBase
{
    private readonly HealthArticleService _service;

    public HealthArticlesController(HealthArticleService service)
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
        var article = await _service.GetByIdAsync(id);

        if (article == null)
            return NotFound();

        return Ok(article);
    }

    [HttpPost]
    public async Task<IActionResult> Create(HealthArticle article)
    {
        var created = await _service.CreateAsync(article);

        return CreatedAtAction(
            nameof(GetById),
            new { id = created.ArticleId },
            created);
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> Update(
        int id,
        HealthArticle article)
    {
        var success = await _service.UpdateAsync(id, article);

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