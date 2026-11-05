using backend.DTOs.User;

namespace backend.Services.UserService;

public interface IUserService
{
    // =========================
    // Account
    // =========================

    Task<UserResponse?> GetCurrentUserAsync(int userId);

    Task<UserResponse?> GetUserByIdAsync(int userId);

    Task<List<UserResponse>> GetAllUsersAsync();

    Task<UserResponse?> UpdateCurrentUserAsync(
        int userId,
        UpdateUserRequest request
    );

    // =========================
    // Password
    // =========================

    Task<bool> ChangePasswordAsync(
        int userId,
        ChangePasswordRequest request
    );

    // =========================
    // Account status
    // =========================

    Task<bool> SetAccountStatusAsync(
        int userId,
        bool isActive
    );

    // =========================
    // Role
    // =========================

    Task<bool> ChangeRoleAsync(
        int userId,
        string roleName
    );

    // =========================
    // Permission
    // =========================

    Task<bool> HasRoleAsync(
        int userId,
        string roleName
    );
    
    Task<DashboardStatsResponse> GetDashboardStatsAsync();
    
    Task<List<RoleResponse>> GetAllRolesAsync();
    
    Task<List<RoleResponse>> GetUserRolesAsync(int userId);

    Task<UserResponse?> CreateUserAsync(CreateUserRequest request);
    
    Task<UserResponse?> UpdateUserByAdminAsync(
        int userId,
        UpdateUserByAdminRequest request
    );
}