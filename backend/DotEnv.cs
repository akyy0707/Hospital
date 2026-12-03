namespace backend;

/// <summary>
/// Nạp file .env vào biến môi trường trước khi ASP.NET đọc cấu hình.
/// Khóa dùng quy ước của ASP.NET: dấu "__" tương ứng ":" (ví dụ Jwt__Key = Jwt:Key).
/// Biến môi trường đã có sẵn (do hệ điều hành, CI hoặc hosting đặt) được ưu tiên, không bị ghi đè.
/// </summary>
public static class DotEnv
{
    public static int Load(string path)
    {
        if (!File.Exists(path))
            return 0;

        var loaded = 0;
        foreach (var rawLine in File.ReadAllLines(path))
        {
            var line = rawLine.Trim();
            if (line.Length == 0 || line.StartsWith('#'))
                continue;

            if (line.StartsWith("export ", StringComparison.Ordinal))
                line = line["export ".Length..].TrimStart();

            var separator = line.IndexOf('=');
            if (separator <= 0)
                continue;

            var key = line[..separator].Trim();
            var value = line[(separator + 1)..].Trim();

            if (value.Length >= 2 &&
                ((value[0] == '"' && value[^1] == '"') || (value[0] == '\'' && value[^1] == '\'')))
            {
                value = value[1..^1];
            }
            else
            {
                // Cho phép chú thích cuối dòng khi giá trị không đặt trong ngoặc.
                var comment = value.IndexOf(" #", StringComparison.Ordinal);
                if (comment >= 0)
                    value = value[..comment].TrimEnd();
            }

            if (Environment.GetEnvironmentVariable(key) != null)
                continue;

            Environment.SetEnvironmentVariable(key, value);
            loaded++;
        }

        return loaded;
    }
}
