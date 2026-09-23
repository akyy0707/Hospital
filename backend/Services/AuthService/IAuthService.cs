using backend.DTOs.Auth;

namespace backend.Services.AuthService;

public interface IAuthService
{
    Task<AuthResponse> RegisterAsync(RegisterRequest request);

    Task<AuthResponse> RegisterAdminAsync(RegisterRequest request);
    
    Task<AuthResponse?> LoginAsync(LoginRequest request);

    Task<string?> ForgotPasswordAsync(ForgotPasswordRequest request);

    Task<bool> ResetPasswordAsync(ResetPasswordRequest request);
}