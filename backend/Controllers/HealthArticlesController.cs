using backend.Authorization;
using System.Security.Claims;
using backend.DTOs;
using backend.Services.HealthArticleService;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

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
    [HasPermission(Permissions.ContentManage)]
    public async Task<IActionResult> GetAll()
    {
        return Ok(await _service.GetAllAsync());
    }

    [HttpGet("published")]
    [AllowAnonymous]
    public async Task<IActionResult> GetPublished()
    {
        return Ok(await _service.GetPublishedAsync());
    }

    [HttpGet("{id:int}")]
    [AllowAnonymous]
    public async Task<IActionResult> GetById(int id)
    {
        var article = await _service.GetByIdAsync(id, User.HasPermission(Permissions.ContentManage));
        return article == null ? NotFound() : Ok(article);
    }

    [HttpPost]
    [HasPermission(Permissions.ContentManage)]
    public async Task<IActionResult> Create([FromBody] HealthArticleRequest request)
    {
        var authorId = GetCurrentUserId();
        if (authorId == null)
        {
            return Unauthorized();
        }

        try
        {
            var created = await _service.CreateAsync(request, authorId.Value);
            return CreatedAtAction(nameof(GetById), new { id = created.ArticleId }, created);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
        catch (DbUpdateException)
        {
            return Conflict(new { message = "Slug bài viết đã tồn tại hoặc không hợp lệ." });
        }
    }

    [HttpPut("{id:int}")]
    [HasPermission(Permissions.ContentManage)]
    public async Task<IActionResult> Update(
        int id,
        [FromBody] HealthArticleRequest request)
    {
        try
        {
            var updated = await _service.UpdateAsync(id, request);
            return updated == null ? NotFound() : Ok(updated);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
        catch (DbUpdateException)
        {
            return Conflict(new { message = "Slug bài viết đã tồn tại hoặc không hợp lệ." });
        }
    }

    [HttpDelete("{id:int}")]
    [HasPermission(Permissions.ContentManage)]
    public async Task<IActionResult> Delete(int id)
    {
        return await _service.DeleteAsync(id) ? NoContent() : NotFound();
    }

    private int? GetCurrentUserId()
    {
        var claim = User.FindFirst(ClaimTypes.NameIdentifier);
        return claim != null && int.TryParse(claim.Value, out var userId)
            ? userId
            : null;
    }
}
