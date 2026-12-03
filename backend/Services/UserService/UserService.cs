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
            "PATIENT",
            "PHARMACIST",
            "CASHIER",
            "RECEPTIONIST",
            "NURSE",
            "TECHNICIAN",
            "ACCOUNTANT",
            "HR_MANAGER"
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

        if (roleName == "PATIENT" &&
            !await _context.Patients.AnyAsync(x => x.UserId == userId))
        {
            _context.Patients.Add(new backend.Models.Patient
            {
                UserId = userId,
                PatientCode = $"BN{userId:D6}",
                CreatedAt = DateTime.UtcNow
            });
        }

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
    
    public async Task<DashboardStatsResponse> GetDashboardStatsAsync()
    {
        var totalUsers = await _context.Users.CountAsync();

        var activeUsers = await _context.Users
            .CountAsync(x => x.IsActive);

        var inactiveUsers = await _context.Users
            .CountAsync(x => !x.IsActive);

        var totalPatients = await _context.Patients.CountAsync();

        var totalDoctors = await _context.Doctors.CountAsync();

        return new DashboardStatsResponse
        {
            TotalUsers = totalUsers,
            TotalPatients = totalPatients,
            TotalDoctors = totalDoctors,
            ActiveUsers = activeUsers,
            InactiveUsers = inactiveUsers
        };
    }
    
    public async Task<List<RoleResponse>> GetAllRolesAsync()
    {
        return await _context.Roles
            .OrderBy(x => x.RoleId)
            .Select(x => new RoleResponse
            {
                RoleId = x.RoleId,
                RoleName = x.RoleName,
                Description = x.Description
            })
            .ToListAsync();
    }
    
    public async Task<List<RoleResponse>> GetUserRolesAsync(int userId)
    {
        return await _context.UserRoles
            .Where(x => x.UserId == userId)
            .Include(x => x.Role)
            .Select(x => new RoleResponse
            {
                RoleId = x.Role.RoleId,
                RoleName = x.Role.RoleName,
                Description = x.Role.Description
            })
            .ToListAsync();
    }
    
    public async Task<UserResponse?> CreateUserAsync(
        CreateUserRequest request)
    {
        var username = request.Username.Trim();
        var email = request.Email.Trim().ToLower();
        var roleName = request.Role.Trim().ToUpper();

        if (await _context.Users.AnyAsync(x => x.Username == username))
            throw new InvalidOperationException(
                "Username đã tồn tại.");

        if (await _context.Users.AnyAsync(x => x.Email == email))
            throw new InvalidOperationException(
                "Email đã tồn tại.");

        var role = await _context.Roles
            .FirstOrDefaultAsync(x => x.RoleName == roleName);

        if (role == null)
            throw new InvalidOperationException(
                "Role không tồn tại.");

        await using var transaction = await _context.Database.BeginTransactionAsync();

        var user = new backend.Models.User
        {
            Username = username,
            Email = email,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(
                request.Password
            ),
            FullName = request.FullName.Trim(),
            Phone = request.Phone,
            Gender = request.Gender,
            Address = request.Address,
            IsActive = true
        };

        _context.Users.Add(user);

        await _context.SaveChangesAsync();

        _context.UserRoles.Add(
            new backend.Models.UserRole
            {
                UserId = user.UserId,
                RoleId = role.RoleId
            }
        );

        if (roleName == "PATIENT")
        {
            _context.Patients.Add(new backend.Models.Patient
            {
                UserId = user.UserId,
                PatientCode = $"BN{user.UserId:D6}",
                CreatedAt = DateTime.UtcNow
            });
        }

        await _context.SaveChangesAsync();
        await transaction.CommitAsync();

        await _context.Entry(user)
            .Collection(x => x.UserRoles)
            .Query()
            .Include(x => x.Role)
            .LoadAsync();

        return MapToResponse(user);
    }
    
    // =====================================================
// ADMIN - UPDATE USER
// =====================================================

public async Task<UserResponse?> UpdateUserByAdminAsync(
    int userId,
    UpdateUserByAdminRequest request)
{
    var user = await _context.Users
        .Include(x => x.UserRoles)
            .ThenInclude(x => x.Role)
        .FirstOrDefaultAsync(x => x.UserId == userId);

    if (user == null)
        return null;

    var username = request.Username.Trim();

    var email = request.Email.Trim().ToLower();

    var roleName = request.Role.Trim().ToUpper();

    // =================================================
    // CHECK USERNAME
    // =================================================

    var usernameExists = await _context.Users
        .AnyAsync(x =>
            x.Username == username &&
            x.UserId != userId
        );

    if (usernameExists)
    {
        throw new InvalidOperationException(
            "Username đã tồn tại."
        );
    }

    // =================================================
    // CHECK EMAIL
    // =================================================

    var emailExists = await _context.Users
        .AnyAsync(x =>
            x.Email == email &&
            x.UserId != userId
        );

    if (emailExists)
    {
        throw new InvalidOperationException(
            "Email đã tồn tại."
        );
    }

    // =================================================
    // CHECK ROLE
    // =================================================

    var allowedRoles = new[]
    {
        "ADMIN",
        "DOCTOR",
        "PATIENT",
        "PHARMACIST",
        "CASHIER",
        "RECEPTIONIST",
        "NURSE",
        "TECHNICIAN",
        "ACCOUNTANT",
        "HR_MANAGER"
    };

    if (!allowedRoles.Contains(roleName))
    {
        throw new InvalidOperationException(
            "Role không hợp lệ."
        );
    }

    var role = await _context.Roles
        .FirstOrDefaultAsync(
            x => x.RoleName == roleName
        );

    if (role == null)
    {
        throw new InvalidOperationException(
            "Role không tồn tại."
        );
    }

    // =================================================
    // UPDATE BASIC INFORMATION
    // =================================================

    user.Username = username;

    user.Email = email;

    user.FullName = request.FullName.Trim();

    user.Phone = request.Phone;

    user.Gender = request.Gender;

    user.Address = request.Address;

    user.IsActive = request.IsActive;

    // =================================================
    // UPDATE PASSWORD
    // Chỉ đổi nếu Admin nhập password mới
    // =================================================

    if (!string.IsNullOrWhiteSpace(request.Password))
    {
        user.PasswordHash =
            BCrypt.Net.BCrypt.HashPassword(
                request.Password
            );
    }

    // =================================================
    // UPDATE ROLE
    // =================================================

    _context.UserRoles.RemoveRange(
        user.UserRoles
    );

    user.UserRoles = new List<backend.Models.UserRole>
    {
        new backend.Models.UserRole
        {
            UserId = user.UserId,
            RoleId = role.RoleId
        }
    };

    if (roleName == "PATIENT" &&
        !await _context.Patients.AnyAsync(x => x.UserId == userId))
    {
        _context.Patients.Add(new backend.Models.Patient
        {
            UserId = userId,
            PatientCode = $"BN{userId:D6}",
            CreatedAt = DateTime.UtcNow
        });
    }

    await _context.SaveChangesAsync();

    // =================================================
    // LOAD ROLE AGAIN
    // =================================================

    await _context.Entry(user)
        .Collection(x => x.UserRoles)
        .Query()
        .Include(x => x.Role)
        .LoadAsync();

    return MapToResponse(user);
    }
}