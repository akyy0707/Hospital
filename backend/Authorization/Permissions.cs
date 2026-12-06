namespace backend.Authorization;

/// <summary>Một quyền trong hệ thống.</summary>
/// <param name="Key">Khóa lưu trong DB và claim "permission".</param>
/// <param name="Group">Nhóm hiển thị trên màn hình phân quyền.</param>
/// <param name="Name">Tên ngắn.</param>
/// <param name="Description">Mô tả cho admin.</param>
/// <param name="DefaultRoles">Role có sẵn được cấp quyền này khi khởi tạo (không gồm ADMIN).</param>
/// <param name="AdminExcluded">
/// Quyền ADMIN không có: thao tác lâm sàng của bác sĩ phụ trách và cổng bệnh nhân.
/// Admin chỉ xem dữ liệu lâm sàng, không ghi thay bác sĩ.
/// </param>
public sealed record PermissionDefinition(
    string Key,
    string Group,
    string Name,
    string Description,
    IReadOnlyList<string> DefaultRoles,
    bool AdminExcluded = false);

/// <summary>
/// Danh mục quyền. Thêm quyền mới: khai báo hằng số, thêm vào <see cref="All"/>,
/// rồi gắn <c>[HasPermission(Permissions.X)]</c> cho endpoint.
/// </summary>
public static class Permissions
{
    public const string ClaimType = "permission";
    public const string AdminRole = "ADMIN";

    // Quản trị hệ thống
    public const string UsersManage = "users.manage";
    public const string RolesManage = "roles.manage";
    public const string CatalogManage = "catalog.manage";
    public const string ServicesView = "services.view";
    public const string ServicesManage = "services.manage";
    public const string SchedulesManage = "schedules.manage";
    public const string ContentManage = "content.manage";
    public const string NotificationsSend = "notifications.send";

    // Nhân sự
    public const string StaffManage = "staff.manage";
    public const string PayrollManage = "payroll.manage";
    public const string StaffSchedulesAccess = "staff-schedules.access";
    public const string StaffSchedulesManage = "staff-schedules.manage";
    public const string DoctorSchedulesManage = "doctor-schedules.manage";

    // Tài chính
    public const string BillingView = "billing.view";
    public const string BillingCollect = "billing.collect";
    public const string ReportsFinance = "reports.finance";
    public const string ExpensesManage = "expenses.manage";

    // Tiếp đón
    public const string AppointmentsManage = "appointments.manage";
    public const string EncountersCheckIn = "encounters.checkin";
    public const string EncountersQueue = "encounters.queue";

    // Cận lâm sàng
    public const string ServiceOrdersProcess = "service-orders.process";
    public const string ServiceOrdersViewAll = "service-orders.view-all";
    public const string ServiceOrdersResults = "service-orders.results";
    public const string ServiceOrdersCancel = "service-orders.cancel";

    // Lâm sàng
    public const string DoctorWorkspace = "doctor.workspace";
    public const string ClinicalRead = "clinical.read";
    public const string ClinicalReadAll = "clinical.read-all";
    public const string ClinicalWrite = "clinical.write";
    public const string PrescriptionsWrite = "prescriptions.write";

    // Nhà thuốc
    public const string PharmacyDispense = "pharmacy.dispense";
    public const string PharmacyInventory = "pharmacy.inventory";
    public const string MedicinesManage = "medicines.manage";

    // Bệnh nhân
    public const string PatientPortal = "patient.portal";

    private const string GAdmin = "Quản trị hệ thống";
    private const string GServices = "Danh mục dịch vụ khám";
    private const string GHr = "Nhân sự";
    private const string GFinance = "Tài chính - kế toán";
    private const string GFront = "Tiếp đón";
    private const string GParaclinical = "Cận lâm sàng";
    private const string GClinical = "Lâm sàng";
    private const string GPharmacy = "Nhà thuốc";
    private const string GPatient = "Bệnh nhân";

    public static readonly IReadOnlyList<PermissionDefinition> All =
    [
        new(UsersManage, GAdmin, "Quản lý người dùng",
            "Tạo, sửa, khóa tài khoản và đổi vai trò của mọi người dùng; xem bảng điều khiển.", []),
        new(RolesManage, GAdmin, "Quản lý vai trò và phân quyền",
            "Tạo vai trò mới, chọn quyền cho từng vai trò.", []),
        new(CatalogManage, GAdmin, "Quản lý khoa, bác sĩ",
            "Thêm, sửa, xóa khoa và hồ sơ bác sĩ.", []),
        new(ServicesView, GServices, "Xem dịch vụ khám",
            "Xem danh sách dịch vụ khám đang cung cấp.", ["DOCTOR", "PATIENT", "ACCOUNTANT"]),
        new(ServicesManage, GServices, "Quản lý dịch vụ khám",
            "Thêm, sửa và ngừng cung cấp dịch vụ khám.", ["ACCOUNTANT"]),
        new(SchedulesManage, GAdmin, "Quản lý lịch làm việc",
            "Quản lý slot khám được tạo từ lịch bác sĩ.", []),
        new(ContentManage, GAdmin, "Đăng tin tức, bài viết",
            "Viết, sửa, xóa tin tức và bài viết sức khỏe, xem bản nháp.", []),
        new(NotificationsSend, GAdmin, "Gửi thông báo",
            "Gửi thông báo thủ công tới người dùng.", []),

        new(StaffManage, GHr, "Quản lý nhân viên",
            "Tạo, khóa/mở và đổi vai trò cho nhân viên thuộc các vai trò do phòng nhân sự quản lý.", ["HR_MANAGER"]),
        new(PayrollManage, GHr, "Tính lương",
            "Hồ sơ lương, lập bảng lương tháng, duyệt và chi trả.", ["HR_MANAGER"]),
        new(StaffSchedulesAccess, GHr, "Đăng ký và xem lịch trực",
            "Nhân viên đăng ký ca làm và xem phân công khu vực, công việc.", ["HR_MANAGER", "DOCTOR", "NURSE", "RECEPTIONIST", "TECHNICIAN", "PHARMACIST", "CASHIER", "ACCOUNTANT"]),
        new(StaffSchedulesManage, GHr, "Quản lý lịch trực nhân viên",
            "Phòng nhân sự xem, duyệt, điều chỉnh, xóa và phân công ca làm cho nhân viên.", ["HR_MANAGER"]),
        new(DoctorSchedulesManage, GHr, "Quản lý lịch đăng ký của bác sĩ",
            "Phòng nhân sự xem, duyệt, từ chối, sửa và xóa lịch khám định kỳ do bác sĩ đăng ký.", ["HR_MANAGER"]),

        new(BillingView, GFinance, "Xem hóa đơn",
            "Xem danh sách và chi tiết hóa đơn.", ["CASHIER", "ACCOUNTANT"]),
        new(BillingCollect, GFinance, "Thu ngân",
            "Quét mã thanh toán, lập hóa đơn, thu tiền và hoàn tiền.", ["CASHIER"]),
        new(ReportsFinance, GFinance, "Báo cáo thu/chi",
            "Báo cáo doanh thu, chi phí và lãi/lỗ theo kỳ.", ["ACCOUNTANT"]),
        new(ExpensesManage, GFinance, "Ghi nhận khoản chi",
            "Thêm, sửa, xóa các khoản chi khác (điện nước, vật tư...).", ["ACCOUNTANT"]),

        new(AppointmentsManage, GFront, "Quản lý lịch hẹn",
            "Xem và xác nhận mọi lịch hẹn.", ["RECEPTIONIST"]),
        new(EncountersCheckIn, GFront, "Check-in tại quầy",
            "Check-in bệnh nhân không dùng QR.", ["RECEPTIONIST"]),
        new(EncountersQueue, GFront, "Hàng đợi khám",
            "Xem danh sách bệnh nhân đang chờ khám.", ["NURSE", "RECEPTIONIST"]),

        new(ServiceOrdersProcess, GParaclinical, "Thực hiện chỉ định",
            "Xem hàng đợi xét nghiệm/hình ảnh và bắt đầu thực hiện.", ["DOCTOR", "NURSE", "TECHNICIAN"]),
        new(ServiceOrdersViewAll, GParaclinical, "Xem mọi chỉ định",
            "Xem chỉ định của mọi lượt khám, không giới hạn theo bác sĩ phụ trách.", ["NURSE", "TECHNICIAN"]),
        new(ServiceOrdersResults, GParaclinical, "Nhập kết quả",
            "Nhập kết quả xét nghiệm và chẩn đoán hình ảnh.", ["DOCTOR", "TECHNICIAN"]),
        new(ServiceOrdersCancel, GParaclinical, "Hủy chỉ định",
            "Hủy chỉ định chưa thực hiện.", ["DOCTOR"]),

        new(DoctorWorkspace, GClinical, "Không gian bác sĩ",
            "Lịch làm việc, bệnh nhân của tôi, quét QR check-in, kết thúc lượt khám. Cần hồ sơ bác sĩ.", ["DOCTOR"],
            AdminExcluded: true),
        new(ClinicalRead, GClinical, "Xem dữ liệu lâm sàng",
            "Xem bệnh án, chẩn đoán, kết quả trong phạm vi của mình (bác sĩ phụ trách, chính bệnh nhân).", ["DOCTOR", "PATIENT"]),
        new(ClinicalReadAll, GClinical, "Xem mọi hồ sơ lâm sàng",
            "Xem bệnh án, đơn thuốc, kết quả của mọi bệnh nhân.", []),
        new(ClinicalWrite, GClinical, "Ghi bệnh án",
            "Lập, sửa bệnh án, chẩn đoán và chỉ định cận lâm sàng (chỉ trên ca mình phụ trách).", ["DOCTOR"],
            AdminExcluded: true),
        new(PrescriptionsWrite, GClinical, "Kê đơn thuốc",
            "Kê và sửa đơn thuốc (chỉ trên ca mình phụ trách).", ["DOCTOR"],
            AdminExcluded: true),

        new(PharmacyDispense, GPharmacy, "Cấp phát thuốc",
            "Hàng đợi đơn thuốc, quét mã nhận thuốc, cấp phát.", ["PHARMACIST"]),
        new(PharmacyInventory, GPharmacy, "Quản lý kho thuốc",
            "Nhập lô, điều chỉnh tồn kho.", ["PHARMACIST"]),
        new(MedicinesManage, GPharmacy, "Danh mục thuốc",
            "Thêm, sửa, ngừng cung cấp thuốc.", ["PHARMACIST"]),

        new(PatientPortal, GPatient, "Cổng bệnh nhân",
            "QR check-in, lượt khám, hóa đơn và mã nhận thuốc của chính mình. Cần hồ sơ bệnh nhân.", ["PATIENT"],
            AdminExcluded: true),
    ];

    private static readonly Dictionary<string, PermissionDefinition> ByKey =
        All.ToDictionary(x => x.Key, StringComparer.Ordinal);

    /// <summary>
    /// Quyền đủ mạnh để tự nâng quyền. Role có các quyền này không được để phòng nhân sự gán.
    /// </summary>
    public static readonly IReadOnlySet<string> Privileged =
        new HashSet<string>(StringComparer.Ordinal) { UsersManage, RolesManage };

    public static bool Exists(string key) => ByKey.ContainsKey(key);

    public static PermissionDefinition? Find(string key) =>
        ByKey.GetValueOrDefault(key);

    /// <summary>Quyền cố định của ADMIN.</summary>
    public static IReadOnlySet<string> AdminPermissions { get; } =
        All.Where(x => !x.AdminExcluded).Select(x => x.Key).ToHashSet(StringComparer.Ordinal);

    /// <summary>Quyền mặc định của một role có sẵn.</summary>
    public static IReadOnlySet<string> DefaultsFor(string roleName)
    {
        if (string.Equals(roleName, AdminRole, StringComparison.Ordinal))
            return AdminPermissions;
        return All.Where(x => x.DefaultRoles.Contains(roleName))
            .Select(x => x.Key)
            .ToHashSet(StringComparer.Ordinal);
    }
}
