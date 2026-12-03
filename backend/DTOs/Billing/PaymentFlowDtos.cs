using System.Text.Json.Serialization;

namespace backend.DTOs.Billing;

/// <summary>Mã thanh toán bệnh nhân đưa cho thu ngân quét.</summary>
public class PaymentCodeResponse
{
    public int EncounterId { get; set; }
    public string PaymentCode { get; set; } = string.Empty;
}

/// <summary>Trạng thái nhận thuốc của một lượt khám (phía bệnh nhân).</summary>
public class MedicinePickupResponse
{
    public int EncounterId { get; set; }

    /// <summary>NoMedicine | Unpaid | Ready | Collected.</summary>
    public string Status { get; set; } = "NoMedicine";

    /// <summary>Chỉ có khi Status = Ready. QR mã hóa "HEALHUB-RX:" + mã này.</summary>
    public string? PickupCode { get; set; }

    public int PrescribedQuantity { get; set; }
    public int DispensedQuantity { get; set; }
}

/// <summary>Kết quả thu ngân tra cứu theo mã thanh toán của bệnh nhân.</summary>
public class BillingLookupResponse
{
    public int EncounterId { get; set; }
    public string AppointmentCode { get; set; } = string.Empty;
    public DateTime AppointmentDate { get; set; }
    public string PatientName { get; set; } = string.Empty;
    public string EncounterStatus { get; set; } = string.Empty;

    /// <summary>Hóa đơn đã lập (nếu có).</summary>
    public InvoiceResponse? Invoice { get; set; }

    /// <summary>Có thể lập hóa đơn ngay hay không (khi chưa có hóa đơn).</summary>
    public bool CanCreateInvoice { get; set; }

    /// <summary>Lý do chưa lập được hóa đơn, để thu ngân hướng dẫn bệnh nhân.</summary>
    public string? BlockingReason { get; set; }
}

/// <summary>Trạng thái cấu hình chuyển khoản để giao diện bật/tắt nút QR.</summary>
public class PaymentConfigResponse
{
    /// <summary>Đã khai báo tài khoản nhận tiền: hiển thị được QR.</summary>
    public bool BankTransferEnabled { get; set; }

    /// <summary>Đã cấu hình API key webhook: hóa đơn tự cập nhật khi tiền về.</summary>
    public bool AutoConfirmEnabled { get; set; }
}

/// <summary>Thông tin chuyển khoản QR qua SePay cho một hóa đơn.</summary>
public class BankTransferResponse
{
    public int InvoiceId { get; set; }
    public string InvoiceNumber { get; set; } = string.Empty;
    public decimal Amount { get; set; }
    public string TransferContent { get; set; } = string.Empty;
    public string BankCode { get; set; } = string.Empty;
    public string AccountNumber { get; set; } = string.Empty;
    public string AccountName { get; set; } = string.Empty;
    public string QrImageUrl { get; set; } = string.Empty;
}

/// <summary>Payload webhook SePay (https://docs.sepay.vn/tich-hop-webhooks.html).</summary>
public class SepayWebhookRequest
{
    [JsonPropertyName("id")]
    public long Id { get; set; }

    [JsonPropertyName("gateway")]
    public string? Gateway { get; set; }

    [JsonPropertyName("transactionDate")]
    public string? TransactionDate { get; set; }

    [JsonPropertyName("accountNumber")]
    public string? AccountNumber { get; set; }

    [JsonPropertyName("code")]
    public string? Code { get; set; }

    [JsonPropertyName("content")]
    public string? Content { get; set; }

    [JsonPropertyName("transferType")]
    public string? TransferType { get; set; }

    [JsonPropertyName("transferAmount")]
    public decimal TransferAmount { get; set; }

    [JsonPropertyName("referenceCode")]
    public string? ReferenceCode { get; set; }

    [JsonPropertyName("description")]
    public string? Description { get; set; }
}

/// <summary>Kết quả xử lý một webhook SePay (dùng cho log và test).</summary>
public enum SepayWebhookOutcome
{
    Recorded,
    Duplicate,
    Ignored,
    UnmatchedInvoice
}
