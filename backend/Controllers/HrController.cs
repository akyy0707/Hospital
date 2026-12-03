using backend.DTOs.User;
using backend.Services.UserService;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace backend.Controllers;

/// <summary>
/// Trưởng phòng nhân sự quản lý tài khoản nhân viên trong phạm vi <see cref="StaffRolePolicy"/>.
/// Admin vẫn dùng /api/User với toàn quyền.
/// </summary>
[ApiController]
[Route("api/hr/staff")]
[Authorize(Roles = "HR_MANAGER,ADMIN")]
public class HrController : ControllerBase
{
    private readonly IUserService _userService;

    public HrController(IUserService userService)
    {
        _userService = userService;
    }

    [HttpGet]
    public async Task<IActionResult> GetStaff()
    {
        var users = await _userService.GetAllUsersAsync();
        return Ok(new
        {
            manageableRoles = StaffRolePolicy.HrManageableRoles,
            staff = users
                .Where(u => StaffRolePolicy.IsHrManageableUser(u.Roles))
                .OrderBy(u => u.FullName)
                .ToList()
        });
    }

    [HttpPost]
    public async Task<IActionResult> CreateStaff([FromBody] CreateUserRequest request)
    {
        if (!StaffRolePolicy.IsHrManageableRole(request.Role))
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
        if (!StaffRolePolicy.IsHrManageableRole(request.Role))
            return BadRequest(new { message = "Vai trò không thuộc phạm vi quản lý của phòng nhân sự." });

        var guard = await EnsureManageableAsync(userId);
        if (guard != null)
            return guard;

        return await _userService.ChangeRoleAsync(userId, request.Role)
            ? Ok(new { message = "Đã đổi vai trò." })
            : BadRequest(new { message = "Không đổi được vai trò." });
    }

    private async Task<IActionResult?> EnsureManageableAsync(int userId)
    {
        var user = await _userService.GetUserByIdAsync(userId);
        if (user == null)
            return NotFound(new { message = "Không tìm thấy tài khoản." });

        if (!User.IsInRole("ADMIN") && !StaffRolePolicy.IsHrManageableUser(user.Roles))
            return StatusCode(StatusCodes.Status403Forbidden,
                new { message = "Tài khoản này nằm ngoài phạm vi quản lý của phòng nhân sự." });

        return null;
    }
}
