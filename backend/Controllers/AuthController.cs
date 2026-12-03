using backend.Authorization;
using backend.DTOs.Auth;
using backend.Services.AuthService;

using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;

namespace backend.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly IAuthService _authService;

    public AuthController(IAuthService authService)
    {
        _authService = authService;
    }

    // =========================================================
    // REGISTER
    // POST: api/auth/register
    // =========================================================

    [HttpPost("register")]
    public async Task<IActionResult> Register(
        RegisterRequest request)
    {
        try
        {
            var result =
                await _authService.RegisterAsync(request);

            return Ok(result);
        }
        catch (Exception ex)
        {
            return BadRequest(new
            {
                message = ex.Message
            });
        }
    }
    
    // =========================================================
    // REGISTER ADMIN
    // POST: api/auth/register-admin
    // =========================================================
    
    [HttpPost("register-admin")]
    [HasPermission(Permissions.UsersManage)]
    public async Task<IActionResult> RegisterAdmin(
        RegisterRequest request)
    {
        try
        {
            var result =
                await _authService.RegisterAdminAsync(request);

            return Ok(result);
        }
        catch (Exception ex)
        {
            return BadRequest(new
            {
                message = ex.Message
            });
        }
    }

    // =========================================================
    // LOGIN
    // POST: api/auth/login
    // =========================================================

    [HttpPost("login")]
    public async Task<IActionResult> Login(
        LoginRequest request)
    {
        try
        {
            var result =
                await _authService.LoginAsync(request);

            if (result == null)
            {
                return Unauthorized(new
                {
                    message = "Username/email hoặc mật khẩu không đúng."
                });
            }

            return Ok(result);
        }
        catch (Exception ex)
        {
            return BadRequest(new
            {
                message = ex.Message      
            });
        }
    }

    // =========================================================
    // FORGOT PASSWORD
    // POST: api/auth/forgot-password
    // =========================================================

    [HttpPost("forgot-password")]
    public async Task<IActionResult> ForgotPassword(
        ForgotPasswordRequest request)
    {
        var token =
            await _authService.ForgotPasswordAsync(request);

        // Production:
        // Không trả token về frontend.
        // Token phải được gửi qua email.

        return Ok(new
        {
            message =
                "Nếu email tồn tại, hướng dẫn đặt lại mật khẩu đã được gửi.",

            // DEVELOPMENT ONLY
            resetToken = token
        });
    }

    // =========================================================
    // RESET PASSWORD
    // POST: api/auth/reset-password
    // =========================================================

    [HttpPost("reset-password")]
    public async Task<IActionResult> ResetPassword(
        ResetPasswordRequest request)
    {
        var success =
            await _authService.ResetPasswordAsync(request);

        if (!success)
        {
            return BadRequest(new
            {
                message =
                    "Token không hợp lệ hoặc đã hết hạn."
            });
        }

        return Ok(new
        {
            message =
                "Đặt lại mật khẩu thành công."
        });
    }

    // =========================================================
    // LOGOUT
    // POST: api/auth/logout
    // =========================================================

    [HttpPost("logout")]
    public IActionResult Logout()
    {
        /*
         * JWT authentication là stateless.
         *
         * Backend không cần xử lý gì nếu frontend
         * xóa JWT token.
         */

        return Ok(new
        {
            message = "Đăng xuất thành công."
        });
    }
}