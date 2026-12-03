using backend.Data;
using backend.Models;
using Microsoft.EntityFrameworkCore;

namespace backend.Services.Hr;

/// <summary>
/// Tính lương: hồ sơ lương từng nhân viên và bảng lương tháng (Draft → Approved → Paid).
/// Nhân viên = tài khoản đang hoạt động có ít nhất một vai trò khác PATIENT (gồm cả bác sĩ).
/// </summary>
public class PayrollService
{
    private const string PatientRole = "PATIENT";
    private const decimal DefaultStandardWorkDays = 26;

    private readonly HospitalDbContext _context;

    public PayrollService(HospitalDbContext context)
    {
        _context = context;
    }

    // =====================================================
    // HỒ SƠ LƯƠNG
    // =====================================================

    public async Task<List<SalaryProfileDto>> GetSalaryProfilesAsync()
    {
        var staff = await StaffQuery(includeInactive: true)
            .Select(u => new
            {
                u.UserId,
                u.FullName,
                u.Username,
                u.IsActive,
                Roles = u.UserRoles.Select(r => r.Role.RoleName).ToList()
            })
            .ToListAsync();
        var salaries = await _context.EmployeeSalaries.AsNoTracking().ToDictionaryAsync(x => x.UserId);

        return staff
            .Select(u =>
            {
                salaries.TryGetValue(u.UserId, out var salary);
                return new SalaryProfileDto
                {
                    UserId = u.UserId,
                    FullName = u.FullName,
                    Username = u.Username,
                    IsActive = u.IsActive,
                    Roles = u.Roles,
                    BaseSalary = salary?.BaseSalary ?? 0,
                    Allowance = salary?.Allowance ?? 0,
                    HasProfile = salary != null,
                    UpdatedAt = salary?.UpdatedAt
                };
            })
            .OrderBy(x => x.FullName)
            .ToList();
    }

    public async Task<ServiceResult<SalaryProfileDto>> SaveSalaryAsync(int userId, SaveSalaryRequest request, int actorUserId)
    {
        if (request.BaseSalary < 0 || request.Allowance < 0)
            return ServiceResult<SalaryProfileDto>.Invalid("Lương cơ bản và phụ cấp không được âm.");
        if (request.BaseSalary > 1_000_000_000 || request.Allowance > 1_000_000_000)
            return ServiceResult<SalaryProfileDto>.Invalid("Mức lương vượt giới hạn cho phép.");

        var user = await StaffQuery(includeInactive: true)
            .Include(u => u.UserRoles).ThenInclude(r => r.Role)
            .FirstOrDefaultAsync(u => u.UserId == userId);
        if (user == null)
            return ServiceResult<SalaryProfileDto>.NotFound("Không tìm thấy nhân viên.");

        var salary = await _context.EmployeeSalaries.FirstOrDefaultAsync(x => x.UserId == userId);
        if (salary == null)
        {
            salary = new EmployeeSalary { UserId = userId };
            _context.EmployeeSalaries.Add(salary);
        }

        salary.BaseSalary = request.BaseSalary;
        salary.Allowance = request.Allowance;
        salary.UpdatedAt = DateTime.UtcNow;
        salary.UpdatedByUserId = actorUserId;
        await _context.SaveChangesAsync();

        return ServiceResult<SalaryProfileDto>.Ok(new SalaryProfileDto
        {
            UserId = user.UserId,
            FullName = user.FullName,
            Username = user.Username,
            IsActive = user.IsActive,
            Roles = user.UserRoles.Select(r => r.Role.RoleName).ToList(),
            BaseSalary = salary.BaseSalary,
            Allowance = salary.Allowance,
            HasProfile = true,
            UpdatedAt = salary.UpdatedAt
        });
    }

    // =====================================================
    // BẢNG LƯƠNG
    // =====================================================

    public async Task<List<PayrollPeriodSummaryDto>> GetPeriodsAsync()
    {
        var periods = await _context.PayrollPeriods
            .AsNoTracking()
            .Include(x => x.Items)
            .OrderByDescending(x => x.Year)
            .ThenByDescending(x => x.Month)
            .ToListAsync();
        return periods.Select(p => ToSummary(p)).ToList();
    }

    public async Task<PayrollPeriodDetailDto?> GetPeriodAsync(int periodId)
    {
        var period = await _context.PayrollPeriods
            .AsNoTracking()
            .Include(x => x.Items).ThenInclude(i => i.User).ThenInclude(u => u.UserRoles).ThenInclude(r => r.Role)
            .FirstOrDefaultAsync(x => x.PayrollPeriodId == periodId);
        return period == null ? null : ToDetail(period);
    }

    public async Task<ServiceResult<PayrollPeriodDetailDto>> CreatePeriodAsync(CreatePayrollRequest request, int actorUserId)
    {
        if (request.Year < 2000 || request.Year > 2100 || request.Month < 1 || request.Month > 12)
            return ServiceResult<PayrollPeriodDetailDto>.Invalid("Tháng hoặc năm không hợp lệ.");
        var standard = request.StandardWorkDays ?? DefaultStandardWorkDays;
        if (standard <= 0 || standard > PayrollCalculator.MaxWorkDays)
            return ServiceResult<PayrollPeriodDetailDto>.Invalid("Ngày công chuẩn phải từ 1 đến 31.");
        if (await _context.PayrollPeriods.AnyAsync(x => x.Year == request.Year && x.Month == request.Month))
            return ServiceResult<PayrollPeriodDetailDto>.Conflict($"Đã có bảng lương tháng {request.Month}/{request.Year}.");

        var period = new PayrollPeriod
        {
            Year = request.Year,
            Month = request.Month,
            StandardWorkDays = standard,
            Note = Trim(request.Note, 500),
            Status = PayrollStatus.Draft,
            CreatedByUserId = actorUserId,
            CreatedAt = DateTime.UtcNow
        };
        _context.PayrollPeriods.Add(period);
        await AddMissingStaffAsync(period);
        await _context.SaveChangesAsync();

        return ServiceResult<PayrollPeriodDetailDto>.Ok((await GetPeriodAsync(period.PayrollPeriodId))!);
    }

    /// <summary>Thêm nhân viên mới vào bảng lương nháp (người vào làm sau khi lập bảng).</summary>
    public async Task<ServiceResult<PayrollPeriodDetailDto>> SyncStaffAsync(int periodId)
    {
        var period = await _context.PayrollPeriods.Include(x => x.Items)
            .FirstOrDefaultAsync(x => x.PayrollPeriodId == periodId);
        if (period == null)
            return ServiceResult<PayrollPeriodDetailDto>.NotFound("Không tìm thấy bảng lương.");
        if (period.Status != PayrollStatus.Draft)
            return ServiceResult<PayrollPeriodDetailDto>.Conflict("Chỉ cập nhật được bảng lương đang nháp.");

        await AddMissingStaffAsync(period);
        await _context.SaveChangesAsync();
        return ServiceResult<PayrollPeriodDetailDto>.Ok((await GetPeriodAsync(periodId))!);
    }

    public async Task<ServiceResult<PayrollItemDto>> UpdateItemAsync(int periodId, int itemId, UpdatePayrollItemRequest request)
    {
        var item = await _context.PayrollItems
            .Include(x => x.PayrollPeriod)
            .Include(x => x.User).ThenInclude(u => u.UserRoles).ThenInclude(r => r.Role)
            .FirstOrDefaultAsync(x => x.PayrollItemId == itemId && x.PayrollPeriodId == periodId);
        if (item == null)
            return ServiceResult<PayrollItemDto>.NotFound("Không tìm thấy dòng lương.");
        if (item.PayrollPeriod.Status != PayrollStatus.Draft)
            return ServiceResult<PayrollItemDto>.Conflict("Bảng lương đã duyệt hoặc đã chi, không sửa được.");

        var error = PayrollCalculator.Validate(
            item.BaseSalary, item.Allowance, request.WorkDays, item.PayrollPeriod.StandardWorkDays,
            request.Bonus, request.Deduction);
        if (error != null)
            return ServiceResult<PayrollItemDto>.Invalid(error);

        item.WorkDays = request.WorkDays;
        item.Bonus = request.Bonus;
        item.Deduction = request.Deduction;
        item.Note = Trim(request.Note, 500);
        Recalculate(item, item.PayrollPeriod.StandardWorkDays);
        await _context.SaveChangesAsync();
        return ServiceResult<PayrollItemDto>.Ok(ToItem(item));
    }

    public async Task<ServiceResult<PayrollPeriodDetailDto>> ApproveAsync(int periodId, int actorUserId)
    {
        var period = await _context.PayrollPeriods.Include(x => x.Items)
            .FirstOrDefaultAsync(x => x.PayrollPeriodId == periodId);
        if (period == null)
            return ServiceResult<PayrollPeriodDetailDto>.NotFound("Không tìm thấy bảng lương.");
        if (period.Status != PayrollStatus.Draft)
            return ServiceResult<PayrollPeriodDetailDto>.Conflict("Chỉ duyệt được bảng lương đang nháp.");
        if (period.Items.Count == 0)
            return ServiceResult<PayrollPeriodDetailDto>.Invalid("Bảng lương chưa có nhân viên nào.");

        period.Status = PayrollStatus.Approved;
        period.ApprovedAt = DateTime.UtcNow;
        period.ApprovedByUserId = actorUserId;
        await _context.SaveChangesAsync();
        return ServiceResult<PayrollPeriodDetailDto>.Ok((await GetPeriodAsync(periodId))!);
    }

    public async Task<ServiceResult<PayrollPeriodDetailDto>> ReopenAsync(int periodId)
    {
        var period = await _context.PayrollPeriods.FirstOrDefaultAsync(x => x.PayrollPeriodId == periodId);
        if (period == null)
            return ServiceResult<PayrollPeriodDetailDto>.NotFound("Không tìm thấy bảng lương.");
        if (period.Status != PayrollStatus.Approved)
            return ServiceResult<PayrollPeriodDetailDto>.Conflict("Chỉ mở lại được bảng lương đã duyệt và chưa chi.");

        period.Status = PayrollStatus.Draft;
        period.ApprovedAt = null;
        period.ApprovedByUserId = null;
        await _context.SaveChangesAsync();
        return ServiceResult<PayrollPeriodDetailDto>.Ok((await GetPeriodAsync(periodId))!);
    }

    /// <summary>Đánh dấu đã chi lương; tổng thực lĩnh được tính vào chi phí của kỳ có ngày chi.</summary>
    public async Task<ServiceResult<PayrollPeriodDetailDto>> MarkPaidAsync(int periodId)
    {
        var period = await _context.PayrollPeriods.FirstOrDefaultAsync(x => x.PayrollPeriodId == periodId);
        if (period == null)
            return ServiceResult<PayrollPeriodDetailDto>.NotFound("Không tìm thấy bảng lương.");
        if (period.Status != PayrollStatus.Approved)
            return ServiceResult<PayrollPeriodDetailDto>.Conflict("Bảng lương phải được duyệt trước khi chi.");

        period.Status = PayrollStatus.Paid;
        period.PaidAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();
        return ServiceResult<PayrollPeriodDetailDto>.Ok((await GetPeriodAsync(periodId))!);
    }

    public async Task<ServiceResult<bool>> DeletePeriodAsync(int periodId)
    {
        var period = await _context.PayrollPeriods.FirstOrDefaultAsync(x => x.PayrollPeriodId == periodId);
        if (period == null)
            return ServiceResult<bool>.NotFound("Không tìm thấy bảng lương.");
        if (period.Status != PayrollStatus.Draft)
            return ServiceResult<bool>.Conflict("Chỉ xóa được bảng lương đang nháp.");

        _context.PayrollPeriods.Remove(period);
        await _context.SaveChangesAsync();
        return ServiceResult<bool>.Ok(true);
    }

    // =====================================================
    // HELPERS
    // =====================================================

    private IQueryable<User> StaffQuery(bool includeInactive) =>
        _context.Users
            .AsNoTracking()
            .Where(u => (includeInactive || u.IsActive) &&
                        u.UserRoles.Any(r => r.Role.RoleName != PatientRole));

    private async Task AddMissingStaffAsync(PayrollPeriod period)
    {
        var existing = period.Items.Select(x => x.UserId).ToHashSet();
        var staffIds = await StaffQuery(includeInactive: false).Select(u => u.UserId).ToListAsync();
        var salaries = await _context.EmployeeSalaries.AsNoTracking()
            .Where(x => staffIds.Contains(x.UserId))
            .ToDictionaryAsync(x => x.UserId);

        foreach (var userId in staffIds.Where(id => !existing.Contains(id)))
        {
            salaries.TryGetValue(userId, out var salary);
            var item = new PayrollItem
            {
                UserId = userId,
                BaseSalary = salary?.BaseSalary ?? 0,
                Allowance = salary?.Allowance ?? 0,
                WorkDays = period.StandardWorkDays
            };
            Recalculate(item, period.StandardWorkDays);
            period.Items.Add(item);
        }
    }

    private static void Recalculate(PayrollItem item, decimal standardWorkDays)
    {
        var amounts = PayrollCalculator.Compute(
            item.BaseSalary, item.Allowance, item.WorkDays, standardWorkDays, item.Bonus, item.Deduction);
        item.GrossPay = amounts.GrossPay;
        item.NetPay = amounts.NetPay;
    }

    private static string? Trim(string? value, int max)
    {
        var text = value?.Trim();
        if (string.IsNullOrEmpty(text))
            return null;
        return text.Length > max ? text[..max] : text;
    }

    private static PayrollPeriodSummaryDto ToSummary(PayrollPeriod p) => new()
    {
        PayrollPeriodId = p.PayrollPeriodId,
        Year = p.Year,
        Month = p.Month,
        StandardWorkDays = p.StandardWorkDays,
        Status = p.Status,
        Note = p.Note,
        EmployeeCount = p.Items.Count,
        TotalGross = p.Items.Sum(i => i.GrossPay),
        TotalDeduction = p.Items.Sum(i => i.Deduction),
        TotalNet = p.Items.Sum(i => i.NetPay),
        CreatedAt = p.CreatedAt,
        ApprovedAt = p.ApprovedAt,
        PaidAt = p.PaidAt
    };

    private static PayrollPeriodDetailDto ToDetail(PayrollPeriod p)
    {
        var s = ToSummary(p);
        return new PayrollPeriodDetailDto
        {
            PayrollPeriodId = s.PayrollPeriodId,
            Year = s.Year,
            Month = s.Month,
            StandardWorkDays = s.StandardWorkDays,
            Status = s.Status,
            Note = s.Note,
            EmployeeCount = s.EmployeeCount,
            TotalGross = s.TotalGross,
            TotalDeduction = s.TotalDeduction,
            TotalNet = s.TotalNet,
            CreatedAt = s.CreatedAt,
            ApprovedAt = s.ApprovedAt,
            PaidAt = s.PaidAt,
            Items = p.Items.Select(ToItem).OrderBy(i => i.FullName).ToList()
        };
    }

    private static PayrollItemDto ToItem(PayrollItem i) => new()
    {
        PayrollItemId = i.PayrollItemId,
        UserId = i.UserId,
        FullName = i.User?.FullName ?? string.Empty,
        Roles = i.User?.UserRoles.Select(r => r.Role.RoleName).ToList() ?? [],
        BaseSalary = i.BaseSalary,
        Allowance = i.Allowance,
        WorkDays = i.WorkDays,
        Bonus = i.Bonus,
        Deduction = i.Deduction,
        GrossPay = i.GrossPay,
        NetPay = i.NetPay,
        Note = i.Note
    };
}
