using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.Extensions.Options;

namespace backend.Authorization;

/// <summary>
/// Yêu cầu người gọi có ÍT NHẤT MỘT trong các quyền đã liệt kê.
/// Nhiều attribute trên cùng action / controller được AND với nhau như [Authorize] thông thường.
/// </summary>
[AttributeUsage(AttributeTargets.Class | AttributeTargets.Method, AllowMultiple = true, Inherited = true)]
public sealed class HasPermissionAttribute : AuthorizeAttribute
{
    public const string PolicyPrefix = "perm:";

    public HasPermissionAttribute(params string[] permissions)
    {
        if (permissions.Length == 0)
            throw new ArgumentException("Cần ít nhất một quyền.", nameof(permissions));
        Permissions = permissions;
        Policy = PolicyPrefix + string.Join('|', permissions);
    }

    public IReadOnlyList<string> Permissions { get; }
}

/// <summary>Sinh policy "perm:a|b" theo yêu cầu, không phải đăng ký trước từng quyền.</summary>
public sealed class PermissionPolicyProvider : IAuthorizationPolicyProvider
{
    private readonly DefaultAuthorizationPolicyProvider _fallback;

    public PermissionPolicyProvider(IOptions<AuthorizationOptions> options)
    {
        _fallback = new DefaultAuthorizationPolicyProvider(options);
    }

    public Task<AuthorizationPolicy> GetDefaultPolicyAsync() => _fallback.GetDefaultPolicyAsync();

    public Task<AuthorizationPolicy?> GetFallbackPolicyAsync() => _fallback.GetFallbackPolicyAsync();

    public Task<AuthorizationPolicy?> GetPolicyAsync(string policyName)
    {
        if (!policyName.StartsWith(HasPermissionAttribute.PolicyPrefix, StringComparison.Ordinal))
            return _fallback.GetPolicyAsync(policyName);

        var keys = policyName[HasPermissionAttribute.PolicyPrefix.Length..]
            .Split('|', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
        var policy = new AuthorizationPolicyBuilder()
            .RequireAuthenticatedUser()
            .RequireAssertion(ctx => keys.Any(ctx.User.HasPermission))
            .Build();
        return Task.FromResult<AuthorizationPolicy?>(policy);
    }
}

public static class PermissionClaimsExtensions
{
    public static bool HasPermission(this ClaimsPrincipal user, string permission) =>
        user.HasClaim(Permissions.ClaimType, permission);

    public static IReadOnlyList<string> GetPermissions(this ClaimsPrincipal user) =>
        user.FindAll(Permissions.ClaimType).Select(x => x.Value).Distinct().Order().ToList();
}
