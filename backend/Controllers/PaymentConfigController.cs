using backend.Authorization;
using backend.Services.Billing;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace backend.Controllers;

/// <summary>
/// Cho giao diện biết có bật chuyển khoản QR / xác nhận tự động qua webhook SePay hay không.
/// Không trả ra số tài khoản hay API key.
/// </summary>
[ApiController]
[Route("api/payments/config")]
[Authorize]
[HasPermission(Permissions.BillingCollect, Permissions.PatientPortal)]
public class PaymentConfigController : ControllerBase
{
    private readonly BillingService _billingService;

    public PaymentConfigController(BillingService billingService)
    {
        _billingService = billingService;
    }

    [HttpGet]
    public IActionResult Get() => Ok(_billingService.GetPaymentConfig());
}
