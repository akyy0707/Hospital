using System.Reflection;
using System.Security.Claims;
using backend.Authorization;
using backend.Controllers;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Routing;
using Microsoft.Extensions.DependencyInjection;

namespace backend.Tests;

/// <summary>
/// Kiểm tra bằng reflection rằng mọi endpoint được bảo vệ bằng quyền trong danh mục,
/// không còn [Authorize(Roles = ...)] và không có endpoint công khai ngoài danh sách cho phép.
/// </summary>
public class EndpointAuthorizationTests
{
    private static readonly Type[] Controllers = typeof(RolesController).Assembly.GetTypes()
        .Where(t => typeof(ControllerBase).IsAssignableFrom(t) && !t.IsAbstract)
        .ToArray();

    private static IEnumerable<(Type Controller, MethodInfo Action)> Actions() =>
        Controllers.SelectMany(c => c
            .GetMethods(BindingFlags.Instance | BindingFlags.Public | BindingFlags.DeclaredOnly)
            .Where(m => m.GetCustomAttributes<HttpMethodAttribute>().Any())
            .Select(m => (c, m)));

    private static IEnumerable<AuthorizeAttribute> AuthorizeOf(Type controller, MethodInfo action) =>
        controller.GetCustomAttributes<AuthorizeAttribute>(true).Concat(action.GetCustomAttributes<AuthorizeAttribute>(true));

    private static IReadOnlyList<string> PermissionsOf(Type controller, MethodInfo action) =>
        AuthorizeOf(controller, action).OfType<HasPermissionAttribute>().SelectMany(a => a.Permissions).ToList();

    private static MethodInfo Action(Type controller, string name) =>
        controller.GetMethods().Single(m => m.Name == name && m.GetCustomAttributes<HttpMethodAttribute>().Any());

    [Fact]
    public void No_endpoint_still_uses_role_based_authorize()
    {
        var offenders = Actions()
            .Where(x => AuthorizeOf(x.Controller, x.Action).Any(a => !string.IsNullOrEmpty(a.Roles)))
            .Select(x => $"{x.Controller.Name}.{x.Action.Name}")
            .ToList();
        Assert.Empty(offenders);
    }

    [Fact]
    public void Every_permission_used_by_an_endpoint_exists_in_catalog()
    {
        var unknown = Actions()
            .SelectMany(x => PermissionsOf(x.Controller, x.Action))
            .Where(key => !Permissions.Exists(key))
            .Distinct()
            .ToList();
        Assert.Empty(unknown);
    }

    [Fact]
    public void Every_catalog_permission_guards_at_least_one_endpoint_or_scope_check()
    {
        var used = Actions().SelectMany(x => PermissionsOf(x.Controller, x.Action)).ToHashSet();
        // Hai quyền chỉ dùng để mở rộng phạm vi dữ liệu bên trong action (không gắn trực tiếp lên endpoint).
        used.Add(Permissions.ServiceOrdersViewAll);
        var unused = Permissions.All.Select(p => p.Key).Where(k => !used.Contains(k)).ToList();
        Assert.Empty(unused);
    }

    [Fact]
    public void Only_allowlisted_endpoints_are_public()
    {
        var allowlist = new HashSet<string>
        {
            "AuthController.Register", "AuthController.Login", "AuthController.ForgotPassword",
            "AuthController.ResetPassword", "AuthController.Logout",
            "DepartmentsController.GetAll", "DepartmentsController.GetById",
            "DoctorsController.GetAll", "DoctorsController.GetById",
            "NewsController.GetPublished", "NewsController.GetById",
            "HealthArticlesController.GetPublished", "HealthArticlesController.GetById",
            "SepayWebhookController.Receive"
        };
        var publicActions = Actions()
            .Where(x => !AuthorizeOf(x.Controller, x.Action).Any() ||
                        x.Action.GetCustomAttribute<AllowAnonymousAttribute>() != null ||
                        x.Controller.GetCustomAttribute<AllowAnonymousAttribute>() != null)
            .Select(x => $"{x.Controller.Name}.{x.Action.Name}")
            .ToList();
        Assert.All(publicActions, name => Assert.Contains(name, allowlist));
    }

    [Theory]
    [InlineData(typeof(RolesController), "Create", Permissions.RolesManage)]
    [InlineData(typeof(PayrollController), "CreatePeriod", Permissions.PayrollManage)]
    [InlineData(typeof(PayrollController), "MarkPaid", Permissions.PayrollManage)]
    [InlineData(typeof(ExpensesController), "Create", Permissions.ExpensesManage)]
    [InlineData(typeof(ServicesController), "GetAll", Permissions.ServicesView)]
    [InlineData(typeof(ServicesController), "GetByDepartment", Permissions.ServicesView)]
    [InlineData(typeof(ServicesController), "GetById", Permissions.ServicesView)]
    [InlineData(typeof(ServicesController), "GetAllForManagement", Permissions.ServicesManage)]
    [InlineData(typeof(ServicesController), "Create", Permissions.ServicesManage)]
    [InlineData(typeof(ServicesController), "Update", Permissions.ServicesManage)]
    [InlineData(typeof(ServicesController), "Delete", Permissions.ServicesManage)]
    [InlineData(typeof(ReportsController), "GetFinance", Permissions.ReportsFinance)]
    [InlineData(typeof(MedicalRecordsController), "SearchLookup", Permissions.ClinicalReadAll)]
    [InlineData(typeof(MedicalRecordsController), "SearchLookup", Permissions.DoctorWorkspace)]
    [InlineData(typeof(HrController), "ChangeRole", Permissions.StaffManage)]
    [InlineData(typeof(StaffSchedulesController), "GetAll", Permissions.StaffSchedulesManage)]
    [InlineData(typeof(StaffSchedulesController), "Register", Permissions.StaffSchedulesAccess)]
    [InlineData(typeof(StaffSchedulesController), "Approve", Permissions.StaffSchedulesManage)]
    [InlineData(typeof(DoctorSchedulesController), "Approve", Permissions.DoctorSchedulesManage)]
    [InlineData(typeof(NewsController), "Create", Permissions.ContentManage)]
    [InlineData(typeof(HealthArticlesController), "Delete", Permissions.ContentManage)]
    [InlineData(typeof(InvoicesController), "AddPayment", Permissions.BillingCollect)]
    [InlineData(typeof(MedicalRecordsController), "Create", Permissions.ClinicalWrite)]
    [InlineData(typeof(PrescriptionsController), "Create", Permissions.PrescriptionsWrite)]
    [InlineData(typeof(PharmacyController), "Confirm", Permissions.PharmacyDispense)]
    [InlineData(typeof(UserController), "ChangeRole", Permissions.UsersManage)]
    public void Endpoint_requires_expected_permission(Type controller, string action, string permission)
    {
        Assert.Contains(permission, PermissionsOf(controller, Action(controller, action)));
    }

    [Fact]
    public void Expense_listing_is_readable_with_report_permission_but_writing_is_not()
    {
        var list = PermissionsOf(typeof(ExpensesController), Action(typeof(ExpensesController), "GetExpenses"));
        var create = PermissionsOf(typeof(ExpensesController), Action(typeof(ExpensesController), "Create"));
        Assert.Contains(Permissions.ReportsFinance, list);
        Assert.DoesNotContain(Permissions.ReportsFinance, create);
    }

    // =====================================================
    // POLICY PROVIDER
    // =====================================================

    private static IAuthorizationService AuthorizationService()
    {
        var services = new ServiceCollection();
        services.AddLogging();
        services.AddAuthorization();
        services.AddSingleton<IAuthorizationPolicyProvider, PermissionPolicyProvider>();
        return services.BuildServiceProvider().GetRequiredService<IAuthorizationService>();
    }

    [Fact]
    public async Task Policy_passes_when_user_has_any_listed_permission()
    {
        var user = TestDb.PrincipalWith(1, ["CUSTOM"], [Permissions.PayrollManage]);
        var result = await AuthorizationService().AuthorizeAsync(
            user, null, new HasPermissionAttribute(Permissions.StaffManage, Permissions.PayrollManage).Policy!);
        Assert.True(result.Succeeded);
    }

    [Fact]
    public async Task Policy_fails_when_user_lacks_all_listed_permissions()
    {
        var user = TestDb.PrincipalWith(1, ["CUSTOM"], [Permissions.BillingView]);
        var result = await AuthorizationService().AuthorizeAsync(
            user, null, new HasPermissionAttribute(Permissions.BillingCollect).Policy!);
        Assert.False(result.Succeeded);
    }

    [Fact]
    public async Task Policy_fails_for_anonymous_user_even_with_permission_claim()
    {
        var anonymous = new ClaimsPrincipal(new ClaimsIdentity(
            [new Claim(Permissions.ClaimType, Permissions.UsersManage)]));
        var result = await AuthorizationService().AuthorizeAsync(
            anonymous, null, new HasPermissionAttribute(Permissions.UsersManage).Policy!);
        Assert.False(result.Succeeded);
    }

    [Fact]
    public void Attribute_requires_at_least_one_permission()
    {
        Assert.Throws<ArgumentException>(() => new HasPermissionAttribute());
    }
}
