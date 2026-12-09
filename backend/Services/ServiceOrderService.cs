using backend.Data;
using backend.DTOs.ServiceOrders;
using backend.Models;
using backend.Services.Notification;
using Microsoft.EntityFrameworkCore;

namespace backend.Services;

public sealed class ServiceOrderService
{
    private const string LabType = "Lab";
    private const string ImagingType = "Imaging";

    private readonly HospitalDbContext _context;

    private readonly INotificationService _notifications;

    public ServiceOrderService(HospitalDbContext context, INotificationService notifications)
    {
        _context = context;
        _notifications = notifications;
    }

    public async Task<IReadOnlyList<ServiceOrderItemResponse>> CreateAsync(
        int userId,
        CreateServiceOrderRequest request)
    {
        if (request.Items == null || request.Items.Count == 0)
        {
            throw new ArgumentException("Order phải có ít nhất một dịch vụ.");
        }

        if (request.Items.Count > 100)
        {
            throw new ArgumentException("Order không được vượt quá 100 dịch vụ.");
        }

        var doctor = await _context.Doctors
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.UserId == userId && x.IsActive);
        if (doctor == null)
        {
            throw new UnauthorizedAccessException("Không tìm thấy bác sĩ đang hoạt động.");
        }

        var encounter = await _context.Encounters
            .Include(x => x.Patient)
                .ThenInclude(x => x.User)
            .FirstOrDefaultAsync(x => x.EncounterId == request.EncounterId);
        if (encounter == null)
        {
            throw new KeyNotFoundException("Không tìm thấy lượt khám.");
        }

        if (encounter.DoctorId != doctor.DoctorId)
        {
            throw new UnauthorizedAccessException("Lượt khám không thuộc phạm vi của bác sĩ.");
        }

        if (encounter.Status != "Open")
        {
            throw new InvalidOperationException("Chỉ có thể tạo order cho lượt khám đang mở.");
        }

        var now = DateTime.UtcNow;
        var order = new ServiceOrder
        {
            EncounterId = encounter.EncounterId,
            DoctorId = doctor.DoctorId,
            Status = "Pending",
            CreatedAt = now,
            Items = request.Items.Select(item =>
            {
                if (item == null)
                {
                    throw new ArgumentException("Order item không được để trống.");
                }

                var type = NormalizeType(item.Type);
                var name = item.Name?.Trim() ?? string.Empty;
                var maxNameLength = type == ImagingType ? 50 : 200;
                if (name.Length == 0 || name.Length > maxNameLength)
                {
                    throw new ArgumentException(
                        $"Tên dịch vụ {type} phải có từ 1 đến {maxNameLength} ký tự.");
                }

                return new ServiceOrderItem
                {
                    Type = type,
                    Name = name,
                    Status = "Pending",
                    OrderedAt = now
                };
            }).ToList()
        };

        _context.ServiceOrders.Add(order);
        await _context.SaveChangesAsync();

        return order.Items
            .Select(item => ToResponse(item, encounter.PatientId, encounter.Patient.User.FullName))
            .ToList();
    }

    public async Task<IReadOnlyList<ServiceOrderItemResponse>> GetQueueAsync(
        string? type,
        int? doctorId)
    {
        var normalizedType = string.IsNullOrWhiteSpace(type) ? null : NormalizeType(type);
        var query = _context.ServiceOrderItems
            .AsNoTracking()
            .Include(x => x.ServiceOrder)
                .ThenInclude(x => x.Encounter)
                    .ThenInclude(x => x.Patient)
                        .ThenInclude(x => x.User)
            .Include(x => x.LabResult)
            .Include(x => x.ImagingResult)
            .Where(x => x.Status == "Pending" || x.Status == "InProgress");

        if (normalizedType != null)
        {
            query = query.Where(x => x.Type == normalizedType);
        }

        if (doctorId.HasValue)
        {
            query = query.Where(x => x.ServiceOrder.DoctorId == doctorId.Value);
        }

        var items = await query
            .OrderBy(x => x.OrderedAt)
            .ToListAsync();

        return items.Select(ToResponse).ToList();
    }

    public async Task<IReadOnlyList<ServiceOrderItemResponse>?> GetByEncounterAsync(
        int encounterId,
        int userId,
        bool isAdmin)
    {
        var encounter = await _context.Encounters
            .AsNoTracking()
            .Include(x => x.Patient)
            .FirstOrDefaultAsync(x => x.EncounterId == encounterId);
        if (encounter == null)
        {
            return null;
        }

        if (!isAdmin)
        {
            var doctorId = await _context.Doctors
                .AsNoTracking()
                .Where(x => x.UserId == userId && x.IsActive)
                .Select(x => (int?)x.DoctorId)
                .FirstOrDefaultAsync();
            var patientId = await _context.Patients
                .AsNoTracking()
                .Where(x => x.UserId == userId)
                .Select(x => (int?)x.PatientId)
                .FirstOrDefaultAsync();

            if (encounter.DoctorId != doctorId && encounter.PatientId != patientId)
            {
                return null;
            }
        }

        var items = await _context.ServiceOrderItems
            .AsNoTracking()
            .Include(x => x.ServiceOrder)
                .ThenInclude(x => x.Encounter)
                    .ThenInclude(x => x.Patient)
                        .ThenInclude(x => x.User)
            .Include(x => x.LabResult)
            .Include(x => x.ImagingResult)
            .Where(x => x.ServiceOrder.EncounterId == encounterId)
            .OrderBy(x => x.OrderedAt)
            .ToListAsync();

        return items.Select(ToResponse).ToList();
    }

    public async Task<ServiceOrderItemResponse?> StartAsync(int itemId, int? doctorId)
    {
        var item = await GetItemAsync(itemId);
        if (item == null)
        {
            return null;
        }

        EnsureDoctorAccess(item, doctorId);
        if (item.Status == "InProgress")
        {
            return ToResponse(item);
        }

        if (item.Status != "Pending")
        {
            throw new InvalidOperationException("Chỉ order đang chờ mới có thể bắt đầu xử lý.");
        }

        item.Status = "InProgress";
        item.StartedAt = DateTime.UtcNow;
        UpdateOrderStatus(item.ServiceOrder);
        await _context.SaveChangesAsync();

        return ToResponse(item);
    }

    public async Task<ServiceOrderItemResponse?> CancelAsync(int itemId, int? doctorId)
    {
        var item = await GetItemAsync(itemId);
        if (item == null)
        {
            return null;
        }

        EnsureDoctorAccess(item, doctorId);
        if (item.Status is not ("Pending" or "InProgress"))
        {
            throw new InvalidOperationException("Chỉ order chưa hoàn tất mới có thể hủy.");
        }

        item.Status = "Cancelled";
        UpdateOrderStatus(item.ServiceOrder);
        await _context.SaveChangesAsync();

        return ToResponse(item);
    }

    public async Task<ServiceOrderItemResponse?> CreateLabResultAsync(
        int itemId,
        int? doctorId,
        CreateLabOrderResultRequest request)
    {
        var item = await GetItemAsync(itemId);
        if (item == null)
        {
            return null;
        }

        EnsureDoctorAccess(item, doctorId);
        EnsureResultCanBeEntered(item, LabType);
        if (string.IsNullOrWhiteSpace(request.Result) &&
            string.IsNullOrWhiteSpace(request.Conclusion) &&
            string.IsNullOrWhiteSpace(request.FileUrl))
        {
            throw new ArgumentException("Cần nhập kết quả, kết luận hoặc tệp kết quả.");
        }

        ValidateMaxLength(request.Result, 500, nameof(request.Result));
        ValidateMaxLength(request.Unit, 50, nameof(request.Unit));
        ValidateMaxLength(request.ReferenceRange, 100, nameof(request.ReferenceRange));
        ValidateMaxLength(request.FileUrl, 500, nameof(request.FileUrl));

        var medicalRecordId = await GetMedicalRecordIdAsync(item.ServiceOrder.EncounterId);
        var result = new LabResult
        {
            MedicalRecordId = medicalRecordId,
            ServiceOrderItemId = item.ServiceOrderItemId,
            ServiceOrderItem = item,
            PatientId = item.ServiceOrder.Encounter.PatientId,
            TestName = item.Name,
            Result = request.Result,
            Unit = request.Unit,
            ReferenceRange = request.ReferenceRange,
            Conclusion = request.Conclusion,
            ResultDate = request.ResultDate ?? DateTime.UtcNow,
            FileUrl = request.FileUrl
        };

        _context.LabResults.Add(result);
        CompleteItem(item);
        await _context.SaveChangesAsync();
        await NotifyResultAsync(item, "xét nghiệm");

        return ToResponse(item);
    }

    public async Task<ServiceOrderItemResponse?> CreateImagingResultAsync(
        int itemId,
        int? doctorId,
        CreateImagingOrderResultRequest request)
    {
        var item = await GetItemAsync(itemId);
        if (item == null)
        {
            return null;
        }

        EnsureDoctorAccess(item, doctorId);
        EnsureResultCanBeEntered(item, ImagingType);
        if (string.IsNullOrWhiteSpace(request.Description) &&
            string.IsNullOrWhiteSpace(request.Conclusion) &&
            string.IsNullOrWhiteSpace(request.FileUrl))
        {
            throw new ArgumentException("Cần nhập mô tả, kết luận hoặc tệp kết quả.");
        }

        ValidateMaxLength(request.FileUrl, 500, nameof(request.FileUrl));

        var medicalRecordId = await GetMedicalRecordIdAsync(item.ServiceOrder.EncounterId);
        var result = new ImagingResult
        {
            MedicalRecordId = medicalRecordId,
            ServiceOrderItemId = item.ServiceOrderItemId,
            ServiceOrderItem = item,
            PatientId = item.ServiceOrder.Encounter.PatientId,
            ImagingType = item.Name,
            Description = request.Description,
            Conclusion = request.Conclusion,
            ResultDate = request.ResultDate ?? DateTime.UtcNow,
            FileUrl = request.FileUrl
        };

        _context.ImagingResults.Add(result);
        CompleteItem(item);
        await _context.SaveChangesAsync();
        await NotifyResultAsync(item, "chẩn đoán hình ảnh");

        return ToResponse(item);
    }

    public async Task<bool> HasCompletedImagingResultAsync(int itemId, int? doctorId)
    {
        var item = await GetItemAsync(itemId);
        if (item == null)
        {
            return false;
        }

        EnsureDoctorAccess(item, doctorId);
        return item.Type == ImagingType &&
            item.Status == "Completed" &&
            item.ImagingResult != null;
    }

    public async Task<ServiceOrderItemResponse?> UpdateImagingResultFileAsync(
        int itemId,
        int? doctorId,
        string fileUrl)
    {
        var item = await GetItemAsync(itemId);
        if (item == null)
        {
            return null;
        }

        EnsureDoctorAccess(item, doctorId);
        if (item.Type != ImagingType || item.Status != "Completed" || item.ImagingResult == null)
        {
            throw new InvalidOperationException("Chỉ có thể cập nhật ảnh cho kết quả chẩn đoán hình ảnh đã hoàn tất.");
        }

        ValidateMaxLength(fileUrl, 500, nameof(fileUrl));
        item.ImagingResult.FileUrl = fileUrl;
        await _context.SaveChangesAsync();
        return ToResponse(item);
    }

    private async Task<ServiceOrderItem?> GetItemAsync(int itemId)
    {
        return await _context.ServiceOrderItems
            .Include(x => x.ServiceOrder)
                .ThenInclude(x => x.Items)
            .Include(x => x.ServiceOrder)
                .ThenInclude(x => x.Encounter)
                    .ThenInclude(x => x.Patient)
                        .ThenInclude(x => x.User)
            .Include(x => x.LabResult)
            .Include(x => x.ImagingResult)
            .FirstOrDefaultAsync(x => x.ServiceOrderItemId == itemId);
    }

    private async Task<int?> GetMedicalRecordIdAsync(int encounterId)
    {
        return await _context.MedicalRecords
            .Where(x => x.EncounterId == encounterId)
            .Select(x => (int?)x.MedicalRecordId)
            .FirstOrDefaultAsync();
    }

    private static void EnsureDoctorAccess(ServiceOrderItem item, int? doctorId)
    {
        if (doctorId.HasValue && item.ServiceOrder.DoctorId != doctorId.Value)
        {
            throw new UnauthorizedAccessException("Order không thuộc phạm vi của bác sĩ.");
        }
    }

    private static void EnsureResultCanBeEntered(ServiceOrderItem item, string expectedType)
    {
        if (item.Type != expectedType)
        {
            throw new InvalidOperationException("Loại kết quả không khớp với order.");
        }

        if (item.Status is not ("Pending" or "InProgress"))
        {
            throw new InvalidOperationException("Order không còn chờ nhập kết quả.");
        }

        if (item.LabResult != null || item.ImagingResult != null)
        {
            throw new InvalidOperationException("Order đã có kết quả.");
        }
    }

    private async Task NotifyResultAsync(ServiceOrderItem item, string kind)
    {
        var patientId = item.ServiceOrder.Encounter.PatientId;
        await _notifications.TryNotifyPatientAsync(
            _context,
            patientId,
            "Có kết quả mới",
            $"Kết quả {kind} \"{item.Name}\" đã có.",
            "GENERAL",
            item.ServiceOrderItemId);
    }
    private static void CompleteItem(ServiceOrderItem item)
    {
        var now = DateTime.UtcNow;
        item.StartedAt ??= now;
        item.CompletedAt = now;
        item.Status = "Completed";
        UpdateOrderStatus(item.ServiceOrder);
    }

    private static void UpdateOrderStatus(ServiceOrder order)
    {
        if (order.Items.All(x => x.Status is "Completed" or "Cancelled"))
        {
            order.Status = order.Items.All(x => x.Status == "Cancelled")
                ? "Cancelled"
                : "Completed";
        }
        else if (order.Items.Any(x => x.Status == "InProgress" || x.Status == "Completed"))
        {
            order.Status = "InProgress";
        }
        else
        {
            order.Status = "Pending";
        }
    }

    private static string NormalizeType(string type)
    {
        if (string.Equals(type, LabType, StringComparison.OrdinalIgnoreCase))
        {
            return LabType;
        }

        if (string.Equals(type, ImagingType, StringComparison.OrdinalIgnoreCase))
        {
            return ImagingType;
        }

        throw new ArgumentException("Loại dịch vụ chỉ được là Lab hoặc Imaging.");
    }

    private static void ValidateMaxLength(string? value, int maxLength, string fieldName)
    {
        if (value?.Length > maxLength)
        {
            throw new ArgumentException($"{fieldName} không được vượt quá {maxLength} ký tự.");
        }
    }

    private static ServiceOrderItemResponse ToResponse(ServiceOrderItem item)
    {
        var patient = item.ServiceOrder.Encounter.Patient;
        var labResult = item.LabResult;
        var imagingResult = item.ImagingResult;

        return ToResponse(
            item,
            patient.PatientId,
            patient.User.FullName,
            labResult?.LabResultId ?? imagingResult?.ImagingResultId,
            labResult?.Result ?? imagingResult?.Description,
            labResult?.Conclusion ?? imagingResult?.Conclusion,
            labResult?.Unit,
            labResult?.ReferenceRange,
            labResult?.ResultDate ?? imagingResult?.ResultDate,
            labResult?.FileUrl ?? imagingResult?.FileUrl);
    }

    private static ServiceOrderItemResponse ToResponse(
        ServiceOrderItem item,
        int patientId,
        string patientName,
        int? resultId = null,
        string? resultSummary = null,
        string? conclusion = null,
        string? unit = null,
        string? referenceRange = null,
        DateTime? resultDate = null,
        string? fileUrl = null)
    {
        return new ServiceOrderItemResponse
        {
            ServiceOrderItemId = item.ServiceOrderItemId,
            ServiceOrderId = item.ServiceOrderId,
            EncounterId = item.ServiceOrder.EncounterId,
            PatientId = patientId,
            PatientName = patientName,
            Type = item.Type,
            Name = item.Name,
            Status = item.Status,
            OrderedAt = item.OrderedAt,
            StartedAt = item.StartedAt,
            CompletedAt = item.CompletedAt,
            ResultId = resultId,
            ResultSummary = resultSummary,
            Conclusion = conclusion,
            Unit = unit,
            ReferenceRange = referenceRange,
            ResultDate = resultDate,
            FileUrl = fileUrl
        };
    }
}
