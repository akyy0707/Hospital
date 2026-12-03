namespace backend.Services.Billing;

/// <summary>
/// Cấu hình nhận chuyển khoản qua SePay (mục "Sepay" trong appsettings / user-secrets).
/// </summary>
public class SepayOptions
{
    public const string SectionName = "Sepay";

    /// <summary>Mã ngân hàng theo danh sách VietQR, ví dụ "MBBank", "VCB" hoặc BIN "970422".</summary>
    public string BankCode { get; set; } = string.Empty;

    /// <summary>Số tài khoản nhận tiền đã liên kết với SePay.</summary>
    public string AccountNumber { get; set; } = string.Empty;

    /// <summary>Tên chủ tài khoản hiển thị cho người chuyển.</summary>
    public string AccountName { get; set; } = string.Empty;

    /// <summary>API key cấu hình ở bước "Bảo mật" khi tạo webhook trên SePay. Đặt bằng user-secrets.</summary>
    public string WebhookApiKey { get; set; } = string.Empty;

    /// <summary>Địa chỉ dịch vụ sinh ảnh QR của SePay.</summary>
    public string QrBaseUrl { get; set; } = "https://vietqr.app/img";

    public bool IsBankTransferConfigured =>
        !string.IsNullOrWhiteSpace(BankCode) && !string.IsNullOrWhiteSpace(AccountNumber);
}
