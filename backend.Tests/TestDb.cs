using System.Security.Claims;
using backend.Authorization;
using backend.Data;
using backend.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.DependencyInjection;

namespace backend.Tests;

/// <summary>Dựng database InMemory có sẵn 10 vai trò hệ thống (HasData) và các dịch vụ phân quyền.</summary>
public sealed class TestDb : IDisposable
{
    private readonly ServiceProvider _provider;

    public TestDb()
    {
        var name = Guid.NewGuid().ToString();
        var services = new ServiceCollection();
        services.AddDbContext<HospitalDbContext>(o => o
            .UseInMemoryDatabase(name)
            .ConfigureWarnings(w => w.Ignore(InMemoryEventId.TransactionIgnoredWarning)));
        services.AddMemoryCache();
        services.AddSingleton<PermissionService>();
        _provider = services.BuildServiceProvider();

        Context = _provider.GetRequiredService<HospitalDbContext>();
        Context.Database.EnsureCreated();
    }

    public HospitalDbContext Context { get; }

    public PermissionService Permissions => _provider.GetRequiredService<PermissionService>();

    public RoleService Roles => new(Context, Permissions);

    public int RoleId(string roleName) => Context.Roles.Single(r => r.RoleName == roleName).RoleId;

    public User AddUser(int userId, string roleName, string? fullName = null, bool isActive = true)
    {
        var user = new User
        {
            UserId = userId,
            Username = $"user{userId}",
            Email = $"user{userId}@test.vn",
            FullName = fullName ?? $"Người dùng {userId}",
            IsActive = isActive
        };
        Context.Users.Add(user);
        Context.UserRoles.Add(new UserRole { UserId = userId, RoleId = RoleId(roleName) });
        Context.SaveChanges();
        return user;
    }

    /// <summary>Principal giống lúc xác thực token: role + quyền mặc định của role thành claim "permission".</summary>
    public static ClaimsPrincipal Principal(int userId, params string[] roles) =>
        PrincipalWith(userId, roles, roles.SelectMany(Authorization.Permissions.DefaultsFor).Distinct());

    public static ClaimsPrincipal PrincipalWith(int userId, IEnumerable<string> roles, IEnumerable<string> permissions)
    {
        var claims = new List<Claim> { new(ClaimTypes.NameIdentifier, userId.ToString()) };
        claims.AddRange(roles.Select(r => new Claim(ClaimTypes.Role, r)));
        claims.AddRange(permissions.Select(p => new Claim(Authorization.Permissions.ClaimType, p)));
        return new ClaimsPrincipal(new ClaimsIdentity(claims, "test"));
    }

    public void Dispose() => _provider.Dispose();
}
