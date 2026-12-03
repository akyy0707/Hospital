using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using backend.Services.AuthService;
using Microsoft.IdentityModel.Tokens;
using Xunit;

namespace backend.Tests;

public class JwtKeyRotationTests
{
    private const string OldKey = "old-key-0123456789-0123456789-0123456789";
    private const string NewKey = "new-key-ABCDEFGHIJ-ABCDEFGHIJ-ABCDEFGHIJ";

    private static string Issue(SigningCredentials credentials) =>
        new JwtSecurityTokenHandler().WriteToken(new JwtSecurityToken(
            issuer: "HospitalAPI",
            audience: "HospitalFrontend",
            claims: [new Claim(ClaimTypes.NameIdentifier, "1")],
            expires: DateTime.UtcNow.AddMinutes(60),
            signingCredentials: credentials));

    private static bool IsValid(string token, JwtKeyRing ring)
    {
        var parameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = "HospitalAPI",
            ValidAudience = "HospitalFrontend",
            IssuerSigningKeys = ring.ValidationKeys,
            ClockSkew = TimeSpan.Zero
        };
        try
        {
            new JwtSecurityTokenHandler().ValidateToken(token, parameters, out _);
            return true;
        }
        catch (SecurityTokenException)
        {
            return false;
        }
    }

    [Fact]
    public void Token_header_carries_kid_of_current_key()
    {
        var ring = JwtKeyRing.Create(NewKey, []);
        var token = new JwtSecurityTokenHandler().ReadJwtToken(Issue(ring.SigningCredentials));

        Assert.Equal(JwtKeyRing.ComputeKeyId(NewKey), token.Header.Kid);
        Assert.Equal(16, token.Header.Kid.Length);
        Assert.DoesNotContain(NewKey, token.Header.Kid);
    }

    [Fact]
    public void Token_signed_with_previous_key_stays_valid_during_rotation_then_expires_when_key_removed()
    {
        var beforeRotation = JwtKeyRing.Create(OldKey, []);
        var token = Issue(beforeRotation.SigningCredentials);

        var duringRotation = JwtKeyRing.Create(NewKey, [OldKey]);
        Assert.True(IsValid(token, duringRotation));
        Assert.True(IsValid(Issue(duringRotation.SigningCredentials), duringRotation));

        var afterRotation = JwtKeyRing.Create(NewKey, []);
        Assert.False(IsValid(token, afterRotation));
    }

    [Fact]
    public void Legacy_token_without_kid_is_still_accepted_by_previous_key()
    {
        // Token phát hành trước khi có tính năng xoay khóa: không có kid trong header.
        var legacyCredentials = new SigningCredentials(
            new SymmetricSecurityKey(Encoding.UTF8.GetBytes(OldKey)),
            SecurityAlgorithms.HmacSha256);
        var token = Issue(legacyCredentials);
        Assert.Null(new JwtSecurityTokenHandler().ReadJwtToken(token).Header.Kid);

        Assert.True(IsValid(token, JwtKeyRing.Create(NewKey, [OldKey])));
        Assert.False(IsValid(token, JwtKeyRing.Create(NewKey, [])));
    }

    [Fact]
    public void Short_or_missing_keys_are_rejected_and_duplicates_ignored()
    {
        Assert.Throws<InvalidOperationException>(() => JwtKeyRing.Create(null, []));
        Assert.Throws<InvalidOperationException>(() => JwtKeyRing.Create("too-short", []));
        var ex = Assert.Throws<InvalidOperationException>(() => JwtKeyRing.Create(NewKey, ["short"]));
        Assert.Contains("Jwt__PreviousKeys__0", ex.Message);

        var ring = JwtKeyRing.Create(NewKey, [NewKey, "", OldKey]);
        Assert.Equal(2, ring.ValidationKeys.Count);
    }
}
