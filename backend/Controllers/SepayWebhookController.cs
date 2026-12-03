using backend.DTOs.Billing;
using backend.Services.Billing;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace backend.Controllers;

/// <summary>
/// Nhận webhook "có tiền vào" từ SePay. Xác thực bằng header "Authorization: Apikey &lt;key&gt;"
/// (chọn phương thức API Key khi tạo webhook trên my.sepay.vn).
/// </summary>
[ApiController]
[Route("api/payments/sepay")]
[AllowAnonymous]
public class SepayWebhookController : ControllerBase
{
    private readonly BillingService _billingService;
    private readonly ILogger<SepayWebhookController> _logger;

    public SepayWebhookController(BillingService billingService, ILogger<SepayWebhookController> logger)
    {
        _billingService = billingService;
        _logger = logger;
    }

    [HttpPost("webhook")]
    public async Task<IActionResult> Receive([FromBody] SepayWebhookRequest request)
    {
        if (!_billingService.IsValidSepayAuthorization(Request.Headers.Authorization))
        {
            _logger.LogWarning("Từ chối webhook SePay: sai hoặc thiếu API key.");
            return Unauthorized(new { success = false });
        }

        var outcome = await _billingService.ApplySepayWebhookAsync(request);
        if (outcome == SepayWebhookOutcome.UnmatchedInvoice)
        {
            // Trả success để SePay không gửi lại; giao dịch cần đối soát thủ công.
            _logger.LogWarning(
                "Webhook SePay {Id}: không tìm thấy hóa đơn trong nội dung \"{Content}\" ({Amount}).",
                request.Id, request.Content, request.TransferAmount);
        }
        else
        {
            _logger.LogInformation("Webhook SePay {Id}: {Outcome}.", request.Id, outcome);
        }

        return Ok(new { success = true });
    }
}
