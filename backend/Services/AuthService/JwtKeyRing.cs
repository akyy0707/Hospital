using System.Security.Cryptography;
using System.Text;
using Microsoft.IdentityModel.Tokens;

namespace backend.Services.AuthService;

/// <summary>
/// Bộ khóa ký JWT hỗ trợ xoay khóa (key rotation).
///
/// - <c>Jwt:Key</c>: khóa hiện tại, dùng để ký token mới.
/// - <c>Jwt:PreviousKeys:0..n</c>: khóa cũ, chỉ dùng để xác thực token đã phát hành trước khi xoay.
///   Giữ tối thiểu bằng thời hạn token (<c>Jwt:ExpireMinutes</c>) rồi xóa.
///
/// Mỗi khóa có <c>kid</c> = 16 ký tự hex đầu của SHA-256(khóa); token mới ghi <c>kid</c> trong header
/// để chọn đúng khóa khi xác thực. Token cũ không có <c>kid</c> được thử với tất cả khóa hợp lệ.
/// </summary>
public sealed class JwtKeyRing
{
    /// <summary>HMAC-SHA256 cần khóa tối thiểu 256 bit; 32 ký tự là mức tối thiểu chấp nhận.</summary>
    public const int MinimumKeyLength = 32;

    public SymmetricSecurityKey SigningKey { get; }
    public IReadOnlyList<SymmetricSecurityKey> ValidationKeys { get; }

    private JwtKeyRing(SymmetricSecurityKey signingKey, IReadOnlyList<SymmetricSecurityKey> validationKeys)
    {
        SigningKey = signingKey;
        ValidationKeys = validationKeys;
    }

    public SigningCredentials SigningCredentials => new(SigningKey, SecurityAlgorithms.HmacSha256);

    public static JwtKeyRing FromConfiguration(IConfiguration configuration)
    {
        var current = configuration["Jwt:Key"];
        var previous = configuration.GetSection("Jwt:PreviousKeys").Get<string[]>() ?? [];
        return Create(current, previous);
    }

    public static JwtKeyRing Create(string? currentKey, IEnumerable<string?> previousKeys)
    {
        if (string.IsNullOrWhiteSpace(currentKey))
            throw new InvalidOperationException("JWT Key chưa được cấu hình (Jwt__Key trong backend/.env).");

        var current = currentKey.Trim();
        EnsureLength(current, "Jwt__Key");

        var signingKey = ToSecurityKey(current);
        var keys = new List<SymmetricSecurityKey> { signingKey };
        var seen = new HashSet<string>(StringComparer.Ordinal) { signingKey.KeyId };

        var index = 0;
        foreach (var raw in previousKeys)
        {
            var name = $"Jwt__PreviousKeys__{index++}";
            if (string.IsNullOrWhiteSpace(raw))
                continue;

            var value = raw.Trim();
            EnsureLength(value, name);
            var key = ToSecurityKey(value);
            if (seen.Add(key.KeyId))
                keys.Add(key);
        }

        return new JwtKeyRing(signingKey, keys);
    }

    /// <summary>Định danh khóa không làm lộ khóa: 16 ký tự hex đầu của SHA-256.</summary>
    public static string ComputeKeyId(string key) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(key)))[..16].ToLowerInvariant();

    private static SymmetricSecurityKey ToSecurityKey(string key) =>
        new(Encoding.UTF8.GetBytes(key)) { KeyId = ComputeKeyId(key) };

    private static void EnsureLength(string key, string name)
    {
        if (key.Length < MinimumKeyLength)
            throw new InvalidOperationException(
                $"{name} phải có ít nhất {MinimumKeyLength} ký tự. Tạo khóa mới bằng PowerShell: " +
                "[Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(48))");
    }
}
