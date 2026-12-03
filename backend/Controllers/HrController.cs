using backend.Authorization;
using backend.DTOs.User;
using backend.Services.UserService;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace backend.Controllers;

/// <summary>
/// Phòng nhân sự quản lý tài khoản nhân viên thuộc các vai trò được đánh dấu "do nhân sự quản lý"
/// (Role.HrManageable, admin cấu hình trên màn hình phân quyền).
/// Người có quyền quản lý người dùng (admin) thao tác được mọi tài khoản.
/// </summary>
[ApiController]
[Route("api/hr/staff")]
[Authorize]
[HasPermission(Permissions.StaffManage)]
public class HrController : ControllerBase
{
    private readonly IUserService _userService;
    private readonly RoleService _roleService;

    public HrController(IUserService userService, RoleService roleService)
    {
        _userService = userService;
        _roleService = roleService;
    }

    [HttpGet]
    public async Task<IActionResult> GetStaff()
    {
        var manageable = await _roleService.GetHrManageableRoleNamesAsync();
        var users = await _userService.GetAllUsersAsync();
        return Ok(new
        {
            manageableRoles = manageable,
            staff = users
                .Where(u => StaffRolePolicy.IsManageableUser(u.Roles, manageable))
                .OrderBy(u => u.FullName)
                .ToList()
        });
    }

    [HttpPost]
    public async Task<IActionResult> CreateStaff([FromBody] CreateUserRequest request)
    {
        var manageable = await _roleService.GetHrManageableRoleNamesAsync();
        if (!StaffRolePolicy.IsManageableRole(request.Role, manageable))
            return BadRequest(new { message = "Vai trò không thuộc phạm vi quản lý của phòng nhân sự." });
        if (string.IsNullOrWhiteSpace(request.Username) ||
            string.IsNullOrWhiteSpace(request.Email) ||
            string.IsNullOrWhiteSpace(request.FullName))
            return BadRequest(new { message = "Vui lòng nhập đủ tên đăng nhập, email và họ tên." });
        if (string.IsNullOrEmpty(request.Password) || request.Password.Length < 6)
            return BadRequest(new { message = "Mật khẩu phải có ít nhất 6 ký tự." });

        try
        {
            var user = await _userService.CreateUserAsync(request);
            return user == null ? BadRequest(new { message = "Không tạo được tài khoản." }) : Ok(user);
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }

    [HttpPut("{userId:int}/status")]
    public async Task<IActionResult> SetStatus(int userId, [FromBody] AccountStatusRequest request)
    {
        var guard = await EnsureManageableAsync(userId);
        if (guard != null)
            return guard;

        return await _userService.SetAccountStatusAsync(userId, request.IsActive)
            ? Ok(new { message = request.IsActive ? "Đã mở khóa tài khoản." : "Đã khóa tài khoản." })
            : NotFound(new { message = "Không tìm thấy tài khoản." });
    }

    [HttpPut("{userId:int}/role")]
    public async Task<IActionResult> ChangeRole(int userId, [FromBody] ChangeRoleRequest request)
    {
        var manageable = await _roleService.GetHrManageableRoleNamesAsync();
        if (!StaffRolePolicy.IsManageableRole(request.Role, manageable))
            return BadRequest(new { message = "Vai trò không thuộc phạm vi quản lý của phòng nhân sự." });

        var guard = await EnsureManageableAsync(userId, manageable);
        if (guard != null)
            return guard;

        return await _userService.ChangeRoleAsync(userId, request.Role)
            ? Ok(new { message = "Đã đổi vai trò." })
            : BadRequest(new { message = "Không đổi được vai trò." });
    }

    private async Task<IActionResult?> EnsureManageableAsync(int userId, IReadOnlyCollection<string>? manageable = null)
    {
        var user = await _userService.GetUserByIdAsync(userId);
        if (user == null)
            return NotFound(new { message = "Không tìm thấy tài khoản." });

        if (User.HasPermission(Permissions.UsersManage))
            return null;

        manageable ??= await _roleService.GetHrManageableRoleNamesAsync();
        if (!StaffRolePolicy.IsManageableUser(user.Roles, manageable))
            return StatusCode(StatusCodes.Status403Forbidden,
                new { message = "Tài khoản này nằm ngoài phạm vi quản lý của phòng nhân sự." });
        return null;
    }
}
