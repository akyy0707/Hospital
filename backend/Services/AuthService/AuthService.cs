using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;

using BCrypt.Net;

using backend.Authorization;
using backend.Data;
using backend.DTOs.Auth;
using backend.Models;

using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

namespace backend.Services.AuthService;

public class AuthService : IAuthService
{
    private readonly HospitalDbContext _context;
    private readonly IConfiguration _configuration;
    private readonly JwtKeyRing _jwtKeys;
    private readonly PermissionService? _permissions;

    /// <summary>Quyền hiện hành của các role, trả về cùng kết quả đăng nhập để frontend dựng menu.</summary>
    private async Task<List<string>> PermissionsForAsync(IEnumerable<string> roles)
    {
        var list = roles.ToList();
        IEnumerable<string> keys = _permissions != null
            ? await _permissions.GetPermissionsAsync(list)
            : list.SelectMany(Permissions.DefaultsFor);
        return keys.Distinct().Order(StringComparer.Ordinal).ToList();
    }

    public AuthService(
        HospitalDbContext context,
        IConfiguration configuration,
        JwtKeyRing jwtKeys,
        PermissionService? permissions = null)
    {
        _permissions = permissions;
        _jwtKeys = jwtKeys;
        _context = context;
        _configuration = configuration;
    }

    // =========================================================
    // REGISTER
    // =========================================================

    public async Task<AuthResponse> RegisterAsync(
     RegisterRequest request)
    {
        var username = request.Username.Trim();
        var email = request.Email.Trim().ToLower();

        // =====================================================
        // CHECK USERNAME
        // =====================================================

        var usernameExists = await _context.Users
            .AnyAsync(x => x.Username == username);

        if (usernameExists)
            throw new Exception("Username đã tồn tại.");

        // =====================================================
        // CHECK EMAIL
        // =====================================================

        var emailExists = await _context.Users
            .AnyAsync(x => x.Email == email);

        if (emailExists)
            throw new Exception("Email đã tồn tại.");

        // =====================================================
        // HASH PASSWORD
        // =====================================================

        var passwordHash = BCrypt.Net.BCrypt.HashPassword(
            request.Password
        );

        // =====================================================
        // CREATE USER
        // =====================================================

        var user = new User
        {
            Username = username,
            Email = email,
            PasswordHash = passwordHash,
            FullName = request.FullName.Trim(),
            Phone = request.Phone,
            IsActive = true,
            CreatedAt = DateTime.Now
        };

        _context.Users.Add(user);

        // Save trước để lấy UserId
        await _context.SaveChangesAsync();

        // =====================================================
        // GET ROLE PATIENT
        // =====================================================

        var patientRole = await _context.Roles
            .FirstOrDefaultAsync(x => x.RoleName == "PATIENT");

        if (patientRole == null)
            throw new Exception("Không tìm thấy role PATIENT.");

        // =====================================================
        // CREATE USER ROLE
        // =====================================================

        var userRole = new UserRole
        {
            UserId = user.UserId,
            RoleId = patientRole.RoleId
        };

        _context.UserRoles.Add(userRole);

        // =====================================================
        // CREATE PATIENT
        // =====================================================

        var patient = new Patient
        {
            UserId = user.UserId,

            // Ví dụ: BN000001
            PatientCode = $"BN{user.UserId:D6}",

            CreatedAt = DateTime.Now
        };

        _context.Patients.Add(patient);

        // Save UserRole + Patient
        await _context.SaveChangesAsync();

        // =====================================================
        // GENERATE JWT
        // =====================================================

        var token = await GenerateJwtTokenAsync(user);

        return new AuthResponse
        {
            UserId = user.UserId,
            Username = user.Username,
            Email = user.Email,
            FullName = user.FullName,
            AvatarUrl = user.AvatarUrl,
            Role = "PATIENT",
            Permissions = await PermissionsForAsync(["PATIENT"]),
            Token = token
        };
    }

    public async Task<AuthResponse> RegisterAdminAsync(
        RegisterRequest request)
    {
        var username = request.Username.Trim();
        var email = request.Email.Trim().ToLower();

        // Check username
        var usernameExists = await _context.Users
            .AnyAsync(x => x.Username == username);

        if (usernameExists)
            throw new Exception("Username đã tồn tại.");

        // Check email
        var emailExists = await _context.Users
            .AnyAsync(x => x.Email == email);

        if (emailExists)
            throw new Exception("Email đã tồn tại.");

        // Hash password
        var passwordHash = BCrypt.Net.BCrypt.HashPassword(
            request.Password
        );

        var user = new User
        {
            Username = username,
            Email = email,
            PasswordHash = passwordHash,
            FullName = request.FullName.Trim(),
            Phone = request.Phone,
            IsActive = true
        };

        _context.Users.Add(user);

        await _context.SaveChangesAsync();

        // =====================================================
        // Assign the ADMIN role from the role table.
        // =====================================================

        var adminRole = await _context.Roles
            .FirstOrDefaultAsync(x => x.RoleName == "ADMIN");

        if (adminRole == null)
            throw new Exception("Không tìm thấy role ADMIN.");

        var userRole = new UserRole
        {
            UserId = user.UserId,
            RoleId = adminRole.RoleId
        };

        _context.UserRoles.Add(userRole);

        await _context.SaveChangesAsync();

        // Generate JWT
        var token = await GenerateJwtTokenAsync(user);

        return new AuthResponse
        {
            UserId = user.UserId,
            Username = user.Username,
            Email = user.Email,
            FullName = user.FullName,
            AvatarUrl = user.AvatarUrl,
            Role = "ADMIN",
            Permissions = await PermissionsForAsync(["ADMIN"]),
            Token = token
        };
    }

    // =========================================================
    // LOGIN
    // =========================================================

    public async Task<AuthResponse?> LoginAsync(
        LoginRequest request)
    {
        var usernameOrEmail =
            request.UsernameOrEmail.Trim();

        var user = await _context.Users
            .Include(x => x.UserRoles)
            .ThenInclude(x => x.Role)
            .FirstOrDefaultAsync(x =>
                x.Username == usernameOrEmail ||
                x.Email == usernameOrEmail.ToLower()
            );

        if (user == null)
            return null;

        // Account locked / disabled
        if (!user.IsActive)
            throw new Exception(
                "Tài khoản đã bị khóa hoặc vô hiệu hóa."
            );

        if (string.IsNullOrWhiteSpace(user.PasswordHash))
            return null;

        // Check password
        var passwordValid =
            BCrypt.Net.BCrypt.Verify(
                request.Password,
                user.PasswordHash
            );

        if (!passwordValid)
            return null;

        var role = user.UserRoles
            .Select(x => x.Role.RoleName)
            .FirstOrDefault()
            ?? "PATIENT";

        var token = await GenerateJwtTokenAsync(user);

        return new AuthResponse
        {
            UserId = user.UserId,
            Username = user.Username,
            Email = user.Email,
            FullName = user.FullName,
            AvatarUrl = user.AvatarUrl,
            Role = role,
            Permissions = await PermissionsForAsync(user.UserRoles.Select(x => x.Role.RoleName)),
            Token = token
        };
    }

    // =========================================================
    // FORGOT PASSWORD
    // =========================================================

    public async Task<string?> ForgotPasswordAsync(
        ForgotPasswordRequest request)
    {
        var email = request.Email.Trim().ToLower();

        var user = await _context.Users
            .FirstOrDefaultAsync(x => x.Email == email);

        // Không tiết lộ email có tồn tại hay không
        if (user == null)
            return null;

        // Generate random token
        var tokenBytes = RandomNumberGenerator.GetBytes(32);

        var token = Convert.ToBase64String(tokenBytes);

        // Hash token trước khi lưu database
        var tokenHash = Convert.ToBase64String(
            SHA256.HashData(
                Encoding.UTF8.GetBytes(token)
            )
        );

        user.PasswordResetTokenHash = tokenHash;

        // Token có hiệu lực 15 phút
        user.PasswordResetTokenExpiry =
            DateTime.UtcNow.AddMinutes(15);

        await _context.SaveChangesAsync();

        // =====================================================
        // DEVELOPMENT
        // =====================================================
        // Production thì KHÔNG trả token trực tiếp.
        // Phải gửi token qua Email.
        // =====================================================

        return token;
    }

    // =========================================================
    // RESET PASSWORD
    // =========================================================

    public async Task<bool> ResetPasswordAsync(
        ResetPasswordRequest request)
    {
        var tokenHash = Convert.ToBase64String(
            SHA256.HashData(
                Encoding.UTF8.GetBytes(request.Token)
            )
        );

        var user = await _context.Users
            .FirstOrDefaultAsync(x =>
                x.PasswordResetTokenHash == tokenHash
            );

        if (user == null)
            return false;

        if (user.PasswordResetTokenExpiry == null)
            return false;

        if (user.PasswordResetTokenExpiry < DateTime.UtcNow)
            return false;

        // Hash password mới
        user.PasswordHash =
            BCrypt.Net.BCrypt.HashPassword(
                request.NewPassword
            );

        // Token chỉ được sử dụng một lần
        user.PasswordResetTokenHash = null;
        user.PasswordResetTokenExpiry = null;

        await _context.SaveChangesAsync();

        return true;
    }

    // =========================================================
    // JWT
    // =========================================================

    private async Task<string> GenerateJwtTokenAsync(User user)
    {
        var roles = await _context.UserRoles
            .Where(x => x.UserId == user.UserId)
            .Include(x => x.Role)
            .Select(x => x.Role.RoleName)
            .ToListAsync();

        var claims = new List<Claim>
        {
            new Claim(
                ClaimTypes.NameIdentifier,
                user.UserId.ToString()
            ),

            new Claim(
                ClaimTypes.Name,
                user.Username
            ),

            new Claim(
                ClaimTypes.Email,
                user.Email
            ),

            new Claim(
                "FullName",
                user.FullName
            )
        };

        foreach (var role in roles)
        {
            claims.Add(
                new Claim(
                    ClaimTypes.Role,
                    role
                )
            );
        }

        // Ký bằng khóa hiện tại; header token mang "kid" để xác thực đúng khóa sau khi xoay.
        var credentials = _jwtKeys.SigningCredentials;

        var expireMinutes =
            int.Parse(
                _configuration["Jwt:ExpireMinutes"] ?? "60"
            );

        var token = new JwtSecurityToken(
            issuer: _configuration["Jwt:Issuer"],
            audience: _configuration["Jwt:Audience"],
            claims: claims,
            expires: DateTime.UtcNow.AddMinutes(expireMinutes),
            signingCredentials: credentials
        );

        return new JwtSecurityTokenHandler()
            .WriteToken(token);
    }
}