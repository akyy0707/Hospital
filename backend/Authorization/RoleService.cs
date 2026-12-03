using System.Text.RegularExpressions;
using backend.Data;
using backend.Models;
using Microsoft.EntityFrameworkCore;

namespace backend.Authorization;

public sealed class PermissionDefinitionDto
{
    public string Key { get; init; } = string.Empty;
    public string Group { get; init; } = string.Empty;
    public string Name { get; init; } = string.Empty;
    public string Description { get; init; } = string.Empty;
    public bool AdminExcluded { get; init; }
    public bool Privileged { get; init; }
}

public sealed class RoleDetailDto
{
    public int RoleId { get; init; }
    public string RoleName { get; init; } = string.Empty;
    public string? Description { get; init; }
    public bool IsSystem { get; init; }
    public bool HrManageable { get; init; }
    /// <summary>ADMIN có bộ quyền cố định, không sửa được.</summary>
    public bool Editable { get; init; }
    public int UserCount { get; init; }
    public IReadOnlyList<string> Permissions { get; init; } = [];
}

public sealed class SaveRoleRequest
{
    public string RoleName { get; set; } = string.Empty;
    public string? Description { get; set; }
    public bool HrManageable { get; set; }
    public List<string> Permissions { get; set; } = [];
}

public enum RoleError
{
    None,
    NotFound,
    Invalid,
    Conflict
}

public sealed record RoleResult(RoleError Error, string? Message, RoleDetailDto? Role)
{
    public bool Success => Error == RoleError.None;
    public static RoleResult Ok(RoleDetailDto role) => new(RoleError.None, null, role);
    public static RoleResult Fail(RoleError error, string message) => new(error, message, null);
}

/// <summary>Quản lý role và quyền của role (màn hình phân quyền của admin).</summary>
public partial class RoleService
{
    private readonly HospitalDbContext _context;
    private readonly PermissionService _permissions;

    public RoleService(HospitalDbContext context, PermissionService permissions)
    {
        _context = context;
        _permissions = permissions;
    }

    [GeneratedRegex("^[A-Z][A-Z0-9_]{2,49}$")]
    private static partial Regex RoleNamePattern();

    public static IReadOnlyList<PermissionDefinitionDto> GetCatalog() =>
        Permissions.All.Select(p => new PermissionDefinitionDto
        {
            Key = p.Key,
            Group = p.Group,
            Name = p.Name,
            Description = p.Description,
            AdminExcluded = p.AdminExcluded,
            Privileged = Permissions.Privileged.Contains(p.Key)
        }).ToList();

    public async Task<List<RoleDetailDto>> GetRolesAsync()
    {
        var roles = await _context.Roles
            .AsNoTracking()
            .Include(r => r.RolePermissions)
            .OrderByDescending(r => r.IsSystem)
            .ThenBy(r => r.RoleId)
            .ToListAsync();
        var counts = await _context.UserRoles
            .GroupBy(x => x.RoleId)
            .Select(g => new { g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.Key, x => x.Count);

        return roles.Select(r => ToDto(r, counts.GetValueOrDefault(r.RoleId))).ToList();
    }

    public async Task<RoleDetailDto?> GetRoleAsync(int roleId)
    {
        var role = await _context.Roles
            .AsNoTracking()
            .Include(r => r.RolePermissions)
            .FirstOrDefaultAsync(r => r.RoleId == roleId);
        if (role == null)
            return null;
        var count = await _context.UserRoles.CountAsync(x => x.RoleId == roleId);
        return ToDto(role, count);
    }

    public async Task<RoleResult> CreateAsync(SaveRoleRequest request)
    {
        var name = (request.RoleName ?? string.Empty).Trim().ToUpperInvariant();
        if (!RoleNamePattern().IsMatch(name))
            return RoleResult.Fail(RoleError.Invalid,
                "Mã vai trò gồm 3-50 ký tự A-Z, 0-9, dấu gạch dưới và bắt đầu bằng chữ cái (ví dụ HEAD_NURSE).");
        if (name == Permissions.AdminRole)
            return RoleResult.Fail(RoleError.Invalid, "Không thể tạo vai trò ADMIN.");
        if (await _context.Roles.AnyAsync(r => r.RoleName == name))
            return RoleResult.Fail(RoleError.Conflict, "Mã vai trò đã tồn tại.");

        var validation = ValidatePermissions(request.Permissions, request.HrManageable);
        if (validation != null)
            return RoleResult.Fail(RoleError.Invalid, validation);

        var role = new Role
        {
            RoleName = name,
            Description = NormalizeDescription(request.Description),
            IsSystem = false,
            HrManageable = request.HrManageable,
            PermissionsSeeded = true
        };
        foreach (var key in NormalizePermissions(request.Permissions))
            role.RolePermissions.Add(new RolePermission { Permission = key });

        _context.Roles.Add(role);
        await _context.SaveChangesAsync();
        _permissions.Invalidate();
        return RoleResult.Ok(ToDto(role, 0));
    }

    public async Task<RoleResult> UpdateAsync(int roleId, SaveRoleRequest request)
    {
        var role = await _context.Roles
            .Include(r => r.RolePermissions)
            .FirstOrDefaultAsync(r => r.RoleId == roleId);
        if (role == null)
            return RoleResult.Fail(RoleError.NotFound, "Không tìm thấy vai trò.");
        if (role.RoleName == Permissions.AdminRole)
            return RoleResult.Fail(RoleError.Invalid, "Vai trò ADMIN có toàn quyền quản trị và không chỉnh sửa được.");

        var requestedName = (request.RoleName ?? string.Empty).Trim().ToUpperInvariant();
        if (role.IsSystem)
        {
            if (requestedName.Length > 0 && requestedName != role.RoleName)
                return RoleResult.Fail(RoleError.Invalid, "Không đổi mã của vai trò hệ thống.");
            if (request.HrManageable != role.HrManageable)
                return RoleResult.Fail(RoleError.Invalid, "Không đổi phạm vi nhân sự của vai trò hệ thống.");
        }
        else if (requestedName.Length > 0 && requestedName != role.RoleName)
        {
            if (!RoleNamePattern().IsMatch(requestedName) || requestedName == Permissions.AdminRole)
                return RoleResult.Fail(RoleError.Invalid, "Mã vai trò không hợp lệ.");
            if (await _context.Roles.AnyAsync(r => r.RoleName == requestedName && r.RoleId != roleId))
                return RoleResult.Fail(RoleError.Conflict, "Mã vai trò đã tồn tại.");
            if (await _context.UserRoles.AnyAsync(x => x.RoleId == roleId))
                return RoleResult.Fail(RoleError.Conflict,
                    "Vai trò đang có người dùng; đổi mã sẽ buộc họ đăng nhập lại. Hãy tạo vai trò mới thay vì đổi mã.");
            role.RoleName = requestedName;
        }

        var validation = ValidatePermissions(request.Permissions, role.IsSystem ? role.HrManageable : request.HrManageable);
        if (validation != null)
            return RoleResult.Fail(RoleError.Invalid, validation);

        role.Description = NormalizeDescription(request.Description) ?? role.Description;
        if (!role.IsSystem)
            role.HrManageable = request.HrManageable;

        var wanted = NormalizePermissions(request.Permissions);
        var removed = role.RolePermissions.Where(x => !wanted.Contains(x.Permission)).ToList();
        foreach (var item in removed)
            role.RolePermissions.Remove(item);
        _context.RolePermissions.RemoveRange(removed);
        foreach (var key in wanted.Where(k => role.RolePermissions.All(x => x.Permission != k)))
            role.RolePermissions.Add(new RolePermission { RoleId = role.RoleId, Permission = key });
        role.PermissionsSeeded = true;

        await _context.SaveChangesAsync();
        _permissions.Invalidate();

        var count = await _context.UserRoles.CountAsync(x => x.RoleId == roleId);
        return RoleResult.Ok(ToDto(role, count, wanted));
    }

    public async Task<RoleResult> DeleteAsync(int roleId)
    {
        var role = await _context.Roles.FirstOrDefaultAsync(r => r.RoleId == roleId);
        if (role == null)
            return RoleResult.Fail(RoleError.NotFound, "Không tìm thấy vai trò.");
        if (role.IsSystem)
            return RoleResult.Fail(RoleError.Invalid, "Không xóa được vai trò hệ thống.");
        if (await _context.UserRoles.AnyAsync(x => x.RoleId == roleId))
            return RoleResult.Fail(RoleError.Conflict, "Vai trò đang được gán cho người dùng. Hãy đổi vai trò của họ trước.");

        _context.Roles.Remove(role);
        await _context.SaveChangesAsync();
        _permissions.Invalidate();
        return RoleResult.Ok(ToDto(role, 0, new HashSet<string>()));
    }

    /// <summary>Role mà phòng nhân sự được tạo tài khoản / gán cho nhân viên.</summary>
    public async Task<List<string>> GetHrManageableRoleNamesAsync() =>
        await _context.Roles
            .Where(r => r.HrManageable && r.RoleName != Permissions.AdminRole)
            .OrderBy(r => r.RoleId)
            .Select(r => r.RoleName)
            .ToListAsync();

    /// <summary>
    /// Ghi quyền mặc định cho role hệ thống chưa khởi tạo (chạy mỗi lần khởi động, idempotent).
    /// Sau lần đầu, quyền do admin quản lý và không bị ghi đè.
    /// </summary>
    public static async Task EnsureDefaultPermissionsAsync(HospitalDbContext context)
    {
        var roles = await context.Roles
            .Include(r => r.RolePermissions)
            .Where(r => r.IsSystem && !r.PermissionsSeeded)
            .ToListAsync();
        foreach (var role in roles)
        {
            if (role.RoleName != Permissions.AdminRole)
            {
                foreach (var key in Permissions.DefaultsFor(role.RoleName)
                             .Where(k => role.RolePermissions.All(x => x.Permission != k)))
                    role.RolePermissions.Add(new RolePermission { RoleId = role.RoleId, Permission = key });
            }

            role.PermissionsSeeded = true;
        }

        if (roles.Count > 0)
            await context.SaveChangesAsync();
    }

    private static string? ValidatePermissions(IEnumerable<string>? keys, bool hrManageable)
    {
        var list = NormalizePermissions(keys);
        var unknown = list.Where(k => !Permissions.Exists(k)).ToList();
        if (unknown.Count > 0)
            return $"Quyền không tồn tại: {string.Join(", ", unknown)}.";
        if (hrManageable && list.Any(Permissions.Privileged.Contains))
            return "Vai trò do phòng nhân sự quản lý không được có quyền quản lý người dùng hoặc phân quyền.";
        return null;
    }

    private static HashSet<string> NormalizePermissions(IEnumerable<string>? keys) =>
        (keys ?? [])
            .Where(k => !string.IsNullOrWhiteSpace(k))
            .Select(k => k.Trim())
            .ToHashSet(StringComparer.Ordinal);

    private static string? NormalizeDescription(string? description)
    {
        var value = description?.Trim();
        if (string.IsNullOrEmpty(value))
            return null;
        return value.Length > 255 ? value[..255] : value;
    }

    private static RoleDetailDto ToDto(Role role, int userCount, IReadOnlySet<string>? permissions = null)
    {
        var isAdmin = role.RoleName == Permissions.AdminRole;
        var keys = isAdmin
            ? Permissions.AdminPermissions
            : permissions ?? role.RolePermissions.Select(x => x.Permission).ToHashSet(StringComparer.Ordinal);
        return new RoleDetailDto
        {
            RoleId = role.RoleId,
            RoleName = role.RoleName,
            Description = role.Description,
            IsSystem = role.IsSystem,
            HrManageable = role.HrManageable,
            Editable = !isAdmin,
            UserCount = userCount,
            Permissions = keys.Where(Permissions.Exists).Order(StringComparer.Ordinal).ToList()
        };
    }
}
