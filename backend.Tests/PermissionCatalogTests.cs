using System.Text.RegularExpressions;
using backend.Authorization;

namespace backend.Tests;

/// <summary>Danh mục quyền và quyền mặc định của các vai trò có sẵn.</summary>
public class PermissionCatalogTests
{
    private static readonly string[] SystemRoles =
        ["ADMIN", "DOCTOR", "PATIENT", "PHARMACIST", "CASHIER", "RECEPTIONIST", "NURSE", "TECHNICIAN", "ACCOUNTANT", "HR_MANAGER"];

    [Fact]
    public void Permission_keys_are_unique()
    {
        var keys = Permissions.All.Select(p => p.Key).ToList();
        Assert.Equal(keys.Count, keys.Distinct().Count());
    }

    [Fact]
    public void Permission_keys_use_lowercase_dotted_format_and_fit_database_column()
    {
        Assert.All(Permissions.All, p =>
        {
            Assert.Matches(new Regex("^[a-z]+(-[a-z]+)*\\.[a-z]+(-[a-z]+)*$"), p.Key);
            Assert.True(p.Key.Length <= 64);
        });
    }

    [Fact]
    public void Every_permission_has_group_name_and_description()
    {
        Assert.All(Permissions.All, p =>
        {
            Assert.False(string.IsNullOrWhiteSpace(p.Group));
            Assert.False(string.IsNullOrWhiteSpace(p.Name));
            Assert.False(string.IsNullOrWhiteSpace(p.Description));
        });
    }

    [Fact]
    public void Default_roles_only_reference_existing_system_roles_and_never_admin()
    {
        var referenced = Permissions.All.SelectMany(p => p.DefaultRoles).Distinct();
        Assert.All(referenced, role =>
        {
            Assert.Contains(role, SystemRoles);
            Assert.NotEqual("ADMIN", role);
        });
    }

    [Theory]
    [InlineData(Permissions.DoctorWorkspace)]
    [InlineData(Permissions.ClinicalWrite)]
    [InlineData(Permissions.PrescriptionsWrite)]
    [InlineData(Permissions.PatientPortal)]
    public void Admin_does_not_get_clinical_write_or_patient_portal(string permission)
    {
        Assert.DoesNotContain(permission, Permissions.AdminPermissions);
        Assert.DoesNotContain(permission, Permissions.DefaultsFor("ADMIN"));
    }

    [Theory]
    [InlineData(Permissions.UsersManage)]
    [InlineData(Permissions.RolesManage)]
    [InlineData(Permissions.ContentManage)]
    [InlineData(Permissions.StaffManage)]
    [InlineData(Permissions.PayrollManage)]
    [InlineData(Permissions.ReportsFinance)]
    [InlineData(Permissions.ExpensesManage)]
    [InlineData(Permissions.ClinicalReadAll)]
    [InlineData(Permissions.StaffSchedulesManage)]
    [InlineData(Permissions.DoctorSchedulesManage)]
    [InlineData(Permissions.ServicesManage)]
    public void Admin_has_every_administrative_permission(string permission)
    {
        Assert.Contains(permission, Permissions.AdminPermissions);
    }

    [Fact]
    public void Admin_permissions_are_exactly_the_non_excluded_catalog()
    {
        var expected = Permissions.All.Where(p => !p.AdminExcluded).Select(p => p.Key).ToHashSet();
        Assert.True(expected.SetEquals(Permissions.AdminPermissions));
    }

    // Quyền mặc định giữ đúng phạm vi truy cập trước khi chuyển sang phân quyền theo permission.
    [Theory]
    [InlineData("HR_MANAGER", Permissions.StaffManage, true)]
    [InlineData("HR_MANAGER", Permissions.PayrollManage, true)]
    [InlineData("HR_MANAGER", Permissions.StaffSchedulesManage, true)]
    [InlineData("HR_MANAGER", Permissions.DoctorSchedulesManage, true)]
    [InlineData("NURSE", Permissions.StaffSchedulesAccess, true)]
    [InlineData("DOCTOR", Permissions.StaffSchedulesAccess, true)]
    [InlineData("PATIENT", Permissions.StaffSchedulesAccess, false)]
    [InlineData("HR_MANAGER", Permissions.ReportsFinance, false)]
    [InlineData("ACCOUNTANT", Permissions.ReportsFinance, true)]
    [InlineData("ACCOUNTANT", Permissions.ExpensesManage, true)]
    [InlineData("ACCOUNTANT", Permissions.BillingView, true)]
    [InlineData("ACCOUNTANT", Permissions.ServicesView, true)]
    [InlineData("ACCOUNTANT", Permissions.ServicesManage, true)]
    [InlineData("ACCOUNTANT", Permissions.BillingCollect, false)]
    [InlineData("CASHIER", Permissions.BillingCollect, true)]
    [InlineData("CASHIER", Permissions.ReportsFinance, false)]
    [InlineData("DOCTOR", Permissions.ClinicalWrite, true)]
    [InlineData("DOCTOR", Permissions.ServicesView, true)]
    [InlineData("DOCTOR", Permissions.ServicesManage, false)]
    [InlineData("DOCTOR", Permissions.ServiceOrdersViewAll, false)]
    [InlineData("NURSE", Permissions.ServiceOrdersResults, false)]
    [InlineData("TECHNICIAN", Permissions.ServiceOrdersResults, true)]
    [InlineData("PATIENT", Permissions.PatientPortal, true)]
    [InlineData("PATIENT", Permissions.ServicesView, true)]
    [InlineData("PATIENT", Permissions.ServicesManage, false)]
    [InlineData("PATIENT", Permissions.ClinicalReadAll, false)]
    [InlineData("PHARMACIST", Permissions.PharmacyDispense, true)]
    [InlineData("PHARMACIST", Permissions.MedicinesManage, true)]
    [InlineData("RECEPTIONIST", Permissions.EncountersCheckIn, true)]
    public void Default_permissions_match_previous_role_access(string role, string permission, bool expected)
    {
        Assert.Equal(expected, Permissions.DefaultsFor(role).Contains(permission));
    }

    [Fact]
    public void Unknown_role_has_no_default_permissions()
    {
        Assert.Empty(Permissions.DefaultsFor("HEAD_NURSE"));
    }

    [Fact]
    public void Privileged_permissions_exist_in_catalog()
    {
        Assert.All(Permissions.Privileged, key => Assert.True(Permissions.Exists(key)));
        Assert.Null(Permissions.Find("not.a-permission"));
    }
}
