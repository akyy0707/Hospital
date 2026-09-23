using backend.Data;
using backend.DTOs.User;
using Microsoft.EntityFrameworkCore;

namespace backend.Services.UserService;

public class UserService : IUserService
{
    private readonly HospitalDbContext _context;

    public UserService(HospitalDbContext context)
    {
        _context = context;
    }

    // =====================================================
    // GET CURRENT USER
    // =====================================================

    public async Task<UserResponse?> GetCurrentUserAsync(int userId)
    {
        var user = await _context.Users
            .Include(x => x.UserRoles)
                .ThenInclude(x => x.Role)
            .FirstOrDefaultAsync(x => x.UserId == userId);

        if (user == null)
            return null;

        return MapToResponse(user);
    }


    // =====================================================
    // GET USER BY ID
    // =====================================================

    public async Task<UserResponse?> GetUserByIdAsync(int userId)
    {
        var user = await _context.Users
            .Include(x => x.UserRoles)
                .ThenInclude(x => x.Role)
            .FirstOrDefaultAsync(x => x.UserId == userId);

        if (user == null)
            return null;

        return MapToResponse(user);
    }


    // =====================================================
    // GET ALL USERS
    // =====================================================

    public async Task<List<UserResponse>> GetAllUsersAsync()
    {
        var users = await _context.Users
            .Include(x => x.UserRoles)
                .ThenInclude(x => x.Role)
            .OrderBy(x => x.UserId)
            .ToListAsync();

        return users
            .Select(MapToResponse)
            .ToList();
    }


    // =====================================================
    // UPDATE CURRENT USER
    // =====================================================

    public async Task<UserResponse?> UpdateCurrentUserAsync(
        int userId,
        UpdateUserRequest request)
    {
        var user = await _context.Users
            .Include(x => x.UserRoles)
                .ThenInclude(x => x.Role)
            .FirstOrDefaultAsync(x => x.UserId == userId);

        if (user == null)
            return null;

        user.FullName = request.FullName.Trim();
        user.Phone = request.Phone;
        user.AvatarUrl = request.AvatarUrl;
        user.Gender = request.Gender;
        user.Address = request.Address;

        await _context.SaveChangesAsync();

        return MapToResponse(user);
    }


    // =====================================================
    // CHANGE PASSWORD
    // =====================================================

    public async Task<bool> ChangePasswordAsync(
        int userId,
        ChangePasswordRequest request)
    {
        if (request.NewPassword != request.ConfirmPassword)
            return false;

        var user = await _context.Users
            .FirstOrDefaultAsync(x => x.UserId == userId);

        if (user == null)
            return false;

        var currentPasswordValid =
            BCrypt.Net.BCrypt.Verify(
                request.CurrentPassword,
                user.PasswordHash
            );

        if (!currentPasswordValid)
            return false;

        user.PasswordHash =
            BCrypt.Net.BCrypt.HashPassword(
                request.NewPassword
            );

        await _context.SaveChangesAsync();

        return true;
    }


    // =====================================================
    // LOCK / UNLOCK ACCOUNT
    // =====================================================

    public async Task<bool> SetAccountStatusAsync(
        int userId,
        bool isActive)
    {
        var user = await _context.Users
            .FirstOrDefaultAsync(x => x.UserId == userId);

        if (user == null)
            return false;

        user.IsActive = isActive;

        await _context.SaveChangesAsync();

        return true;
    }


    // =====================================================
    // CHANGE ROLE
    // =====================================================

    public async Task<bool> ChangeRoleAsync(
        int userId,
        string roleName)
    {
        roleName = roleName.Trim().ToUpper();

        var allowedRoles = new[]
        {
            "ADMIN",
            "DOCTOR",
            "PATIENT"
        };

        if (!allowedRoles.Contains(roleName))
            return false;

        var user = await _context.Users
            .Include(x => x.UserRoles)
            .FirstOrDefaultAsync(x => x.UserId == userId);

        if (user == null)
            return false;

        var role = await _context.Roles
            .FirstOrDefaultAsync(x => x.RoleName == roleName);

        if (role == null)
            return false;

        // Xóa role hiện tại
        _context.UserRoles.RemoveRange(
            user.UserRoles
        );

        // Thêm role mới
        user.UserRoles = new List<backend.Models.UserRole>
        {
            new backend.Models.UserRole
            {
                UserId = user.UserId,
                RoleId = role.RoleId
            }
        };

        await _context.SaveChangesAsync();

        return true;
    }


    // =====================================================
    // CHECK ROLE
    // =====================================================

    public async Task<bool> HasRoleAsync(
        int userId,
        string roleName)
    {
        roleName = roleName.Trim().ToUpper();

        return await _context.UserRoles
            .Include(x => x.Role)
            .AnyAsync(x =>
                x.UserId == userId &&
                x.Role.RoleName == roleName
            );
    }


    // =====================================================
    // MAP ENTITY -> DTO
    // =====================================================

    private static UserResponse MapToResponse(
        backend.Models.User user)
    {
        return new UserResponse
        {
            UserId = user.UserId,
            Username = user.Username,
            Email = user.Email,
            FullName = user.FullName,
            Phone = user.Phone,
            AvatarUrl = user.AvatarUrl,
            Gender = user.Gender,
            Address = user.Address,
            IsActive = user.IsActive,
            CreatedAt = user.CreatedAt,

            Roles = user.UserRoles
                .Select(x => x.Role.RoleName)
                .ToList()
        };
    }
}