using backend.Authorization;
using System.Security.Claims;
using backend.DTOs.User;
using backend.Services.UserService;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace backend.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class UserController : ControllerBase
{
    private readonly IUserService _userService;

    public UserController(IUserService userService)
    {
        _userService = userService;
    }


    // =====================================================
    // GET CURRENT USER
    // =====================================================

    [HttpGet("me")]
    public async Task<IActionResult> GetMe()
    {
        var userId = GetCurrentUserId();

        if (userId == null)
            return Unauthorized(new
            {
                message = "Token không hợp lệ."
            });

        var user =
            await _userService.GetCurrentUserAsync(
                userId.Value
            );

        if (user == null)
            return NotFound(new
            {
                message = "Không tìm thấy tài khoản."
            });

        // Quyền hiện hành (đã gắn vào token lúc xác thực) để frontend đồng bộ menu.
        user.Permissions = User.GetPermissions().ToList();
        return Ok(user);
    }


    // =====================================================
    // UPDATE CURRENT USER
    // =====================================================

    [HttpPut("me")]
    public async Task<IActionResult> UpdateMe(
        UpdateUserRequest request)
    {
        var userId = GetCurrentUserId();

        if (userId == null)
            return Unauthorized();

        var user =
            await _userService.UpdateCurrentUserAsync(
                userId.Value,
                request
            );

        if (user == null)
            return NotFound(new
            {
                message = "Không tìm thấy tài khoản."
            });

        return Ok(new
        {
            message = "Cập nhật thông tin thành công.",
            data = user
        });
    }


    // =====================================================
    // CHANGE PASSWORD
    // =====================================================

    [HttpPut("me/change-password")]
    public async Task<IActionResult> ChangePassword(
        ChangePasswordRequest request)
    {
        var userId = GetCurrentUserId();

        if (userId == null)
            return Unauthorized();

        var result =
            await _userService.ChangePasswordAsync(
                userId.Value,
                request
            );

        if (!result)
        {
            return BadRequest(new
            {
                message =
                    "Mật khẩu hiện tại không đúng hoặc mật khẩu mới không khớp."
            });
        }

        return Ok(new
        {
            message = "Đổi mật khẩu thành công."
        });
    }


    // =====================================================
    // ADMIN - GET ALL USERS
    // =====================================================

    [HttpGet]
    [HasPermission(Permissions.UsersManage)]
    public async Task<IActionResult> GetAllUsers()
    {
        var users =
            await _userService.GetAllUsersAsync();

        return Ok(users);
    }


    // =====================================================
    // ADMIN - GET USER BY ID
    // =====================================================

    [HttpGet("{userId:int}")]
    [HasPermission(Permissions.UsersManage)]
    public async Task<IActionResult> GetUserById(
        int userId)
    {
        var user =
            await _userService.GetUserByIdAsync(
                userId
            );

        if (user == null)
        {
            return NotFound(new
            {
                message = "Không tìm thấy tài khoản."
            });
        }

        return Ok(user);
    }


    // =====================================================
    // ADMIN - LOCK / UNLOCK
    // =====================================================

    [HttpPut("{userId:int}/status")]
    [HasPermission(Permissions.UsersManage)]
    public async Task<IActionResult> SetAccountStatus(
        int userId,
        AccountStatusRequest request)
    {
        var result =
            await _userService.SetAccountStatusAsync(
                userId,
                request.IsActive
            );

        if (!result)
        {
            return NotFound(new
            {
                message = "Không tìm thấy tài khoản."
            });
        }

        return Ok(new
        {
            message = request.IsActive
                ? "Mở khóa tài khoản thành công."
                : "Khóa tài khoản thành công."
        });
    }


    // =====================================================
    // ADMIN - CHANGE ROLE
    // =====================================================

    [HttpPut("{userId:int}/role")]
    [HasPermission(Permissions.UsersManage)]
    public async Task<IActionResult> ChangeRole(
        int userId,
        ChangeRoleRequest request)
    {
        var result =
            await _userService.ChangeRoleAsync(
                userId,
                request.Role
            );

        if (!result)
        {
            return BadRequest(new
            {
                message =
                    "User hoặc role không hợp lệ."
            });
        }

        return Ok(new
        {
            message = "Thay đổi quyền thành công."
        });
    }


    // =====================================================
    // TEST AUTHENTICATION
    // =====================================================

    [HttpGet("check-auth")]
    public IActionResult CheckAuthentication()
    {
        var userId = GetCurrentUserId();

        var username =
            User.FindFirst(ClaimTypes.Name)?.Value;

        var roles =
            User.FindAll(ClaimTypes.Role)
                .Select(x => x.Value)
                .ToList();

        return Ok(new
        {
            authenticated = User.Identity?.IsAuthenticated,
            userId = userId,
            username = username,
            roles = roles
        });
    }


    // =====================================================
    // GET CURRENT USER ID
    // =====================================================

    private int? GetCurrentUserId()
    {
        var userIdString =
            User.FindFirst(
                ClaimTypes.NameIdentifier
            )?.Value;

        if (int.TryParse(userIdString, out var userId))
            return userId;

        return null;
    }
    
    [HttpGet("dashboard/stats")]
    [HasPermission(Permissions.UsersManage)]
    public async Task<IActionResult> GetDashboardStats()
    {
        var stats = await _userService.GetDashboardStatsAsync();

        return Ok(stats);
    }
    
    [HttpGet("roles")]
    [HasPermission(Permissions.UsersManage, Permissions.StaffManage, Permissions.RolesManage)]
    public async Task<IActionResult> GetRoles()
    {
        var roles = await _userService.GetAllRolesAsync();

        return Ok(roles);
    }
    
    [HttpGet("{userId:int}/roles")]
    [HasPermission(Permissions.UsersManage)]
    public async Task<IActionResult> GetUserRoles(int userId)
    {
        var roles = await _userService.GetUserRolesAsync(userId);

        return Ok(roles);
    }
    
    [HttpPost]
    [HasPermission(Permissions.UsersManage)]
    public async Task<IActionResult> CreateUser(
        CreateUserRequest request)
    {
        try
        {
            var user = await _userService.CreateUserAsync(request);

            return CreatedAtAction(
                nameof(GetUserById),
                new { userId = user!.UserId },
                user
            );
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new
            {
                message = ex.Message
            });
        }
    }
    
    [HttpPut("{userId:int}")]
    [HasPermission(Permissions.UsersManage)]
    public async Task<IActionResult> UpdateUser(
        int userId,
        UpdateUserByAdminRequest request)
    {
        try
        {
            var user =
                await _userService.UpdateUserByAdminAsync(
                    userId,
                    request
                );

            if (user == null)
            {
                return NotFound(new
                {
                    message = "Không tìm thấy tài khoản."
                });
            }

            return Ok(new
            {
                message = "Cập nhật người dùng thành công.",
                data = user
            });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new
            {
                message = ex.Message
            });
        }
    }
}