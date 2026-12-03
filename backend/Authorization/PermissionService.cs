using backend.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;

namespace backend.Authorization;

/// <summary>
/// Tra quyền theo role. Bảng role → quyền được cache trong bộ nhớ và xóa cache mỗi khi admin sửa phân quyền,
/// nên thay đổi có hiệu lực từ request kế tiếp (không cần đăng nhập lại).
/// </summary>
public class PermissionService
{
    private const string CacheKey = "role-permissions";
    private static readonly TimeSpan CacheDuration = TimeSpan.FromMinutes(10);

    private readonly IServiceScopeFactory _scopeFactory;
    private readonly IMemoryCache _cache;

    public PermissionService(IServiceScopeFactory scopeFactory, IMemoryCache cache)
    {
        _scopeFactory = scopeFactory;
        _cache = cache;
    }

    public async Task<IReadOnlySet<string>> GetPermissionsAsync(IEnumerable<string> roleNames)
    {
        var map = await GetMapAsync();
        return Resolve(roleNames, map);
    }

    public void Invalidate() => _cache.Remove(CacheKey);

    /// <summary>Gộp quyền của các role. ADMIN luôn có bộ quyền cố định.</summary>
    public static IReadOnlySet<string> Resolve(
        IEnumerable<string> roleNames,
        IReadOnlyDictionary<string, IReadOnlySet<string>> map)
    {
        var result = new HashSet<string>(StringComparer.Ordinal);
        foreach (var role in roleNames)
        {
            if (string.Equals(role, Permissions.AdminRole, StringComparison.Ordinal))
                result.UnionWith(Permissions.AdminPermissions);
            else if (map.TryGetValue(role, out var perms))
                result.UnionWith(perms);
        }

        // Bỏ khóa không còn trong danh mục (quyền đã gỡ khỏi code nhưng còn trong DB).
        result.RemoveWhere(x => !Permissions.Exists(x));
        return result;
    }

    private async Task<IReadOnlyDictionary<string, IReadOnlySet<string>>> GetMapAsync()
    {
        if (_cache.TryGetValue(CacheKey, out IReadOnlyDictionary<string, IReadOnlySet<string>>? cached) && cached != null)
            return cached;

        await using var scope = _scopeFactory.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<HospitalDbContext>();
        var rows = await db.RolePermissions
            .AsNoTracking()
            .Select(x => new { x.Role.RoleName, x.Permission })
            .ToListAsync();

        IReadOnlyDictionary<string, IReadOnlySet<string>> map = rows
            .GroupBy(x => x.RoleName, StringComparer.Ordinal)
            .ToDictionary(
                g => g.Key,
                g => (IReadOnlySet<string>)g.Select(x => x.Permission).ToHashSet(StringComparer.Ordinal),
                StringComparer.Ordinal);

        _cache.Set(CacheKey, map, CacheDuration);
        return map;
    }
}
