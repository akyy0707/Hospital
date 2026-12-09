using Microsoft.AspNetCore.Http;

namespace backend.DTOs.ServiceOrders;

public sealed class CreateServiceOrderRequest
{
    public int EncounterId { get; set; }

    public List<CreateServiceOrderItemRequest> Items { get; set; } = [];
}

public sealed class CreateServiceOrderItemRequest
{
    public string Type { get; set; } = string.Empty;

    public string Name { get; set; } = string.Empty;
}

public sealed class CreateLabOrderResultRequest
{
    public string? Result { get; set; }

    public string? Unit { get; set; }

    public string? ReferenceRange { get; set; }

    public string? Conclusion { get; set; }

    public DateTime? ResultDate { get; set; }

    public string? FileUrl { get; set; }
}

public sealed class CreateLabOrderResultUploadRequest
{
    public string? Result { get; set; }

    public string? Unit { get; set; }

    public string? ReferenceRange { get; set; }

    public string? Conclusion { get; set; }

    public DateTime? ResultDate { get; set; }

    public IFormFile? File { get; set; }
}

public sealed class CreateImagingOrderResultRequest
{
    public string? Description { get; set; }

    public string? Conclusion { get; set; }

    public DateTime? ResultDate { get; set; }

    public string? FileUrl { get; set; }
}

public sealed class CreateImagingOrderResultUploadRequest
{
    public string? Description { get; set; }

    public string? Conclusion { get; set; }

    public DateTime? ResultDate { get; set; }

    public IFormFile? File { get; set; }
}

public sealed class ServiceOrderItemResponse
{
    public int ServiceOrderItemId { get; set; }

    public int ServiceOrderId { get; set; }

    public int EncounterId { get; set; }

    public int PatientId { get; set; }

    public string PatientName { get; set; } = string.Empty;

    public string Type { get; set; } = string.Empty;

    public string Name { get; set; } = string.Empty;

    public string Status { get; set; } = string.Empty;

    public DateTime OrderedAt { get; set; }

    public DateTime? StartedAt { get; set; }

    public DateTime? CompletedAt { get; set; }

    public int? ResultId { get; set; }

    public string? ResultSummary { get; set; }

    public string? Conclusion { get; set; }

    public string? Unit { get; set; }

    public string? ReferenceRange { get; set; }

    public DateTime? ResultDate { get; set; }

    public string? FileUrl { get; set; }
}
