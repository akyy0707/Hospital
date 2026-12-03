using backend.Authorization;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace backend.Controllers;

/// <summary>Màn hình phân quyền: tạo vai trò, chọn quyền cho từng vai trò.</summary>
[ApiController]
[Route("api/roles")]
[Authorize]
public class RolesController : ControllerBase
{
    private readonly RoleService _roles;

    public RolesController(RoleService roles)
    {
        _roles = roles;
    }

    [HttpGet("permissions")]
    [HasPermission(Permissions.RolesManage)]
    public IActionResult GetCatalog() => Ok(RoleService.GetCatalog());

    [HttpGet]
    [HasPermission(Permissions.RolesManage)]
    public async Task<IActionResult> GetRoles() => Ok(await _roles.GetRolesAsync());

    [HttpGet("{roleId:int}")]
    [HasPermission(Permissions.RolesManage)]
    public async Task<IActionResult> GetRole(int roleId)
    {
        var role = await _roles.GetRoleAsync(roleId);
        return role == null ? NotFound(new { message = "Không tìm thấy vai trò." }) : Ok(role);
    }

    [HttpPost]
    [HasPermission(Permissions.RolesManage)]
    public async Task<IActionResult> Create([FromBody] SaveRoleRequest request) =>
        ToResponse(await _roles.CreateAsync(request), created: true);

    [HttpPut("{roleId:int}")]
    [HasPermission(Permissions.RolesManage)]
    public async Task<IActionResult> Update(int roleId, [FromBody] SaveRoleRequest request) =>
        ToResponse(await _roles.UpdateAsync(roleId, request));

    [HttpDelete("{roleId:int}")]
    [HasPermission(Permissions.RolesManage)]
    public async Task<IActionResult> Delete(int roleId)
    {
        var result = await _roles.DeleteAsync(roleId);
        return result.Success ? Ok(new { message = "Đã xóa vai trò." }) : ToResponse(result);
    }

    private IActionResult ToResponse(RoleResult result, bool created = false) => result.Error switch
    {
        RoleError.None when created => StatusCode(StatusCodes.Status201Created, result.Role),
        RoleError.None => Ok(result.Role),
        RoleError.NotFound => NotFound(new { message = result.Message }),
        RoleError.Conflict => Conflict(new { message = result.Message }),
        _ => BadRequest(new { message = result.Message })
    };
}
