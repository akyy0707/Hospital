using backend.Authorization;
using backend.Models;
using Microsoft.EntityFrameworkCore;

namespace backend.Tests;

/// <summary>Tạo/sửa/xóa vai trò, chọn quyền và tra quyền theo vai trò.</summary>
public class RoleServiceTests
{
    private static SaveRoleRequest Request(string name, bool hr = false, params string[] permissions) =>
        new() { RoleName = name, Description = "Mô tả", HrManageable = hr, Permissions = permissions.ToList() };

    [Fact]
    public async Task Create_custom_role_with_permissions()
    {
        using var db = new TestDb();
        var result = await db.Roles.CreateAsync(Request("head_nurse", true, Permissions.EncountersQueue, Permissions.ServiceOrdersProcess));

        Assert.True(result.Success);
        Assert.Equal("HEAD_NURSE", result.Role!.RoleName);
        Assert.False(result.Role.IsSystem);
        Assert.True(result.Role.HrManageable);
        Assert.Equal([Permissions.EncountersQueue, Permissions.ServiceOrdersProcess], result.Role.Permissions);
        Assert.Equal(2, await db.Context.RolePermissions.CountAsync(x => x.Role.RoleName == "HEAD_NURSE"));
    }

    [Theory]
    [InlineData("ab")]
    [InlineData("1ABC")]
    [InlineData("HAS SPACE")]
    [InlineData("ADMIN")]
    [InlineData("")]
    public async Task Create_rejects_invalid_role_name(string name)
    {
        using var db = new TestDb();
        var result = await db.Roles.CreateAsync(Request(name));
        Assert.Equal(RoleError.Invalid, result.Error);
    }

    [Fact]
    public async Task Create_rejects_duplicate_role_name()
    {
        using var db = new TestDb();
        var result = await db.Roles.CreateAsync(Request("CASHIER"));
        Assert.Equal(RoleError.Conflict, result.Error);
    }

    [Fact]
    public async Task Create_rejects_unknown_permission()
    {
        using var db = new TestDb();
        var result = await db.Roles.CreateAsync(Request("AUDITOR", false, "billing.view", "money.print"));
        Assert.Equal(RoleError.Invalid, result.Error);
        Assert.Contains("money.print", result.Message);
    }

    [Fact]
    public async Task Hr_managed_role_cannot_hold_privileged_permissions()
    {
        using var db = new TestDb();
        var result = await db.Roles.CreateAsync(Request("IT_SUPPORT", true, Permissions.UsersManage));
        Assert.Equal(RoleError.Invalid, result.Error);
    }

    [Fact]
    public async Task Admin_role_cannot_be_edited()
    {
        using var db = new TestDb();
        var result = await db.Roles.UpdateAsync(db.RoleId("ADMIN"), Request("ADMIN", false, Permissions.BillingView));
        Assert.Equal(RoleError.Invalid, result.Error);
    }

    [Fact]
    public async Task System_role_cannot_be_renamed_or_moved_into_hr_scope()
    {
        using var db = new TestDb();
        var rename = await db.Roles.UpdateAsync(db.RoleId("DOCTOR"), Request("PHYSICIAN"));
        var hr = await db.Roles.UpdateAsync(db.RoleId("DOCTOR"), Request("DOCTOR", true));
        Assert.Equal(RoleError.Invalid, rename.Error);
        Assert.Equal(RoleError.Invalid, hr.Error);
    }

    [Fact]
    public async Task Update_replaces_permission_set_of_system_role()
    {
        using var db = new TestDb();
        var cashier = db.RoleId("CASHIER");
        db.Context.RolePermissions.AddRange(
            new RolePermission { RoleId = cashier, Permission = Permissions.BillingView },
            new RolePermission { RoleId = cashier, Permission = Permissions.BillingCollect });
        await db.Context.SaveChangesAsync();

        var result = await db.Roles.UpdateAsync(cashier, Request("CASHIER", true, Permissions.BillingCollect, Permissions.ReportsFinance));

        Assert.True(result.Success);
        var stored = await db.Context.RolePermissions.Where(x => x.RoleId == cashier).Select(x => x.Permission).OrderBy(x => x).ToListAsync();
        Assert.Equal([Permissions.BillingCollect, Permissions.ReportsFinance], stored);
    }

    [Fact]
    public async Task Custom_role_can_be_renamed_while_unused()
    {
        using var db = new TestDb();
        var created = await db.Roles.CreateAsync(Request("AUDITOR"));
        var result = await db.Roles.UpdateAsync(created.Role!.RoleId, Request("FINANCE_AUDITOR", false, Permissions.ReportsFinance));
        Assert.True(result.Success);
        Assert.Equal("FINANCE_AUDITOR", result.Role!.RoleName);
    }

    [Fact]
    public async Task Custom_role_in_use_cannot_be_renamed()
    {
        using var db = new TestDb();
        var created = await db.Roles.CreateAsync(Request("AUDITOR"));
        db.Context.Users.Add(new User { UserId = 7, Username = "a", Email = "a@x", FullName = "A" });
        db.Context.UserRoles.Add(new UserRole { UserId = 7, RoleId = created.Role!.RoleId });
        await db.Context.SaveChangesAsync();

        var result = await db.Roles.UpdateAsync(created.Role.RoleId, Request("AUDITOR_2"));
        Assert.Equal(RoleError.Conflict, result.Error);
    }

    [Fact]
    public async Task System_role_cannot_be_deleted()
    {
        using var db = new TestDb();
        var result = await db.Roles.DeleteAsync(db.RoleId("NURSE"));
        Assert.Equal(RoleError.Invalid, result.Error);
    }

    [Fact]
    public async Task Custom_role_with_users_cannot_be_deleted_but_unused_one_can()
    {
        using var db = new TestDb();
        var used = (await db.Roles.CreateAsync(Request("USED_ROLE"))).Role!;
        var unused = (await db.Roles.CreateAsync(Request("UNUSED_ROLE", false, Permissions.BillingView))).Role!;
        db.Context.Users.Add(new User { UserId = 8, Username = "b", Email = "b@x", FullName = "B" });
        db.Context.UserRoles.Add(new UserRole { UserId = 8, RoleId = used.RoleId });
        await db.Context.SaveChangesAsync();

        Assert.Equal(RoleError.Conflict, (await db.Roles.DeleteAsync(used.RoleId)).Error);
        Assert.True((await db.Roles.DeleteAsync(unused.RoleId)).Success);
        Assert.False(await db.Context.Roles.AnyAsync(r => r.RoleName == "UNUSED_ROLE"));
        Assert.Equal(RoleError.NotFound, (await db.Roles.DeleteAsync(9999)).Error);
    }

    [Fact]
    public async Task Hr_manageable_roles_come_from_database_flags()
    {
        using var db = new TestDb();
        await db.Roles.CreateAsync(Request("HEAD_NURSE", true));
        await db.Roles.CreateAsync(Request("AUDITOR", false));

        var names = await db.Roles.GetHrManageableRoleNamesAsync();

        Assert.Contains("CASHIER", names);
        Assert.Contains("HEAD_NURSE", names);
        Assert.DoesNotContain("AUDITOR", names);
        Assert.DoesNotContain("DOCTOR", names);
        Assert.DoesNotContain("HR_MANAGER", names);
    }

    [Fact]
    public async Task Default_permissions_are_seeded_once_and_admin_edits_are_kept()
    {
        using var db = new TestDb();
        await RoleService.EnsureDefaultPermissionsAsync(db.Context);
        var hr = db.RoleId("HR_MANAGER");
        Assert.Equal(2, await db.Context.RolePermissions.CountAsync(x => x.RoleId == hr));

        await db.Roles.UpdateAsync(hr, Request("HR_MANAGER", false, Permissions.StaffManage));
        await RoleService.EnsureDefaultPermissionsAsync(db.Context);

        var stored = await db.Context.RolePermissions.Where(x => x.RoleId == hr).Select(x => x.Permission).ToListAsync();
        Assert.Equal([Permissions.StaffManage], stored);
        Assert.Equal(0, await db.Context.RolePermissions.CountAsync(x => x.Role.RoleName == "ADMIN"));
    }

    [Fact]
    public async Task Role_list_reports_admin_as_fixed_with_full_admin_permissions()
    {
        using var db = new TestDb();
        var roles = await db.Roles.GetRolesAsync();
        var admin = roles.Single(r => r.RoleName == "ADMIN");

        Assert.Equal(10, roles.Count(r => r.IsSystem));
        Assert.False(admin.Editable);
        Assert.Equal(Permissions.AdminPermissions.Count, admin.Permissions.Count);
    }

    // =====================================================
    // PermissionService
    // =====================================================

    [Fact]
    public async Task Permission_service_resolves_union_of_roles_from_database()
    {
        using var db = new TestDb();
        await RoleService.EnsureDefaultPermissionsAsync(db.Context);
        var perms = await db.Permissions.GetPermissionsAsync(["CASHIER", "ACCOUNTANT"]);

        Assert.Contains(Permissions.BillingCollect, perms);
        Assert.Contains(Permissions.ReportsFinance, perms);
        Assert.DoesNotContain(Permissions.PayrollManage, perms);
    }

    [Fact]
    public async Task Permission_changes_apply_after_role_update_without_relogin()
    {
        using var db = new TestDb();
        await RoleService.EnsureDefaultPermissionsAsync(db.Context);
        Assert.DoesNotContain(Permissions.ReportsFinance, await db.Permissions.GetPermissionsAsync(["CASHIER"]));

        await db.Roles.UpdateAsync(db.RoleId("CASHIER"), Request("CASHIER", true, Permissions.BillingCollect, Permissions.ReportsFinance));

        Assert.Contains(Permissions.ReportsFinance, await db.Permissions.GetPermissionsAsync(["CASHIER"]));
    }

    [Fact]
    public void Resolve_gives_admin_fixed_set_and_drops_unknown_keys()
    {
        var map = new Dictionary<string, IReadOnlySet<string>>
        {
            ["ADMIN"] = new HashSet<string>(),
            ["AUDITOR"] = new HashSet<string> { Permissions.ReportsFinance, "removed.permission" }
        };

        Assert.True(Permissions.AdminPermissions.SetEquals(PermissionService.Resolve(["ADMIN"], map)));
        Assert.Equal([Permissions.ReportsFinance], PermissionService.Resolve(["AUDITOR", "GHOST"], map));
    }
}
