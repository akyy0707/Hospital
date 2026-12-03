namespace backend.Data;

/// <summary>
/// Cấu hình seed (mục "Seed", trong backend/.env là các biến Seed__*).
/// Mỗi vai trò có đúng một tài khoản; tài khoản nào để trống Username thì bỏ qua.
/// </summary>
public class SeedOptions
{
    public const string SectionName = "Seed";

    /// <summary>Bật seed tài khoản. Tắt ở production sau khi đã tạo tài khoản thật.</summary>
    public bool Enabled { get; set; }

    /// <summary>Seed dữ liệu mẫu: 4 bác sĩ phụ, lịch làm việc, thuốc + lô thuốc, 1 hóa đơn chưa thanh toán.</summary>
    public bool SampleData { get; set; } = true;

    /// <summary>Mật khẩu dùng cho tài khoản không đặt Password riêng (và các bác sĩ mẫu).</summary>
    public string DefaultPassword { get; set; } = string.Empty;

    public SeedAccount Admin { get; set; } = new();
    public SeedAccount Doctor { get; set; } = new();
    public SeedAccount Patient { get; set; } = new();
    public SeedAccount Pharmacist { get; set; } = new();
    public SeedAccount Cashier { get; set; } = new();
    public SeedAccount Receptionist { get; set; } = new();
    public SeedAccount Nurse { get; set; } = new();
    public SeedAccount Technician { get; set; } = new();
    public SeedAccount Accountant { get; set; } = new();
    public SeedAccount HrManager { get; set; } = new();

    public const int MinimumPasswordLength = 6;

    /// <summary>Danh sách (role, tài khoản) theo thứ tự seed.</summary>
    public IReadOnlyList<(string Role, string DefaultFullName, SeedAccount Account)> Accounts() =>
    [
        ("ADMIN", "Quản trị hệ thống", Admin),
        ("DOCTOR", "Nguyễn Văn Minh", Doctor),
        ("PATIENT", "Nguyễn Minh An", Patient),
        ("PHARMACIST", "Dược sĩ Hệ thống", Pharmacist),
        ("CASHIER", "Thu ngân", Cashier),
        ("RECEPTIONIST", "Lễ tân", Receptionist),
        ("NURSE", "Điều dưỡng", Nurse),
        ("TECHNICIAN", "Kỹ thuật viên", Technician),
        ("ACCOUNTANT", "Kế toán trưởng", Accountant),
        ("HR_MANAGER", "Trưởng phòng nhân sự", HrManager)
    ];

    /// <summary>Mật khẩu thực dùng cho một tài khoản, kiểm tra độ dài tối thiểu.</summary>
    public string PasswordFor(SeedAccount account, string role)
    {
        var password = string.IsNullOrWhiteSpace(account.Password) ? DefaultPassword : account.Password;
        if (string.IsNullOrWhiteSpace(password) || password.Length < MinimumPasswordLength)
            throw new InvalidOperationException(
                $"Thiếu mật khẩu seed cho {role}: đặt Seed__DefaultPassword (tối thiểu {MinimumPasswordLength} ký tự) " +
                "hoặc mật khẩu riêng của tài khoản trong backend/.env.");
        return password;
    }
}

public class SeedAccount
{
    public string Username { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;

    /// <summary>Để trống để dùng Seed__DefaultPassword.</summary>
    public string Password { get; set; } = string.Empty;

    public bool IsConfigured => !string.IsNullOrWhiteSpace(Username);

    public string ResolvedEmail =>
        string.IsNullOrWhiteSpace(Email) ? $"{Username.Trim()}@hospital.vn" : Email.Trim().ToLowerInvariant();
}
