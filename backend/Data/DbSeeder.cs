using backend.Models;
using Microsoft.EntityFrameworkCore;

namespace backend.Data;

/// <summary>
/// Seed dữ liệu khởi tạo.
/// - Luôn chạy: migration, danh mục khoa, danh mục dịch vụ (dữ liệu tham chiếu, không chứa tài khoản).
/// - Khi Seed:Enabled: mỗi vai trò một tài khoản lấy từ cấu hình (backend/.env), kèm hồ sơ bác sĩ / bệnh nhân.
/// - Khi thêm Seed:SampleData: bác sĩ mẫu, lịch làm việc, thuốc + lô và hóa đơn mẫu.
/// - Seed:Content độc lập: bổ sung tin tức và bài viết sức khỏe khi backend khởi động.
/// Tài khoản đã tồn tại không bị đổi mật khẩu; seeder chỉ bổ sung vai trò còn thiếu.
/// </summary>
public static partial class DbSeeder
{
    /// <summary>Hồ sơ bác sĩ chính (tài khoản Seed:Doctor).</summary>
    private static readonly SampleDoctor MainDoctorProfile =
        new("", "", "", "", "Male", "BS001", 27, "BS.CKII", "Tim mạch", 15, 300000m);

    /// <summary>Bác sĩ mẫu để có nhiều chuyên khoa khi đặt lịch (chỉ khi SampleData).</summary>
    private static readonly SampleDoctor[] SampleDoctors =
    [
        new("doctor.tran", "doctor.tran@hospital.vn", "Trần Thị Lan", "0901000002", "Female", "BS002", 30, "BS.CKII", "Sản phụ khoa", 12, 300000m),
        new("doctor.le", "doctor.le@hospital.vn", "Lê Hoàng Nam", "0901000003", "Male", "BS003", 21, "BS.CKII", "Ngoại tiêu hoá", 10, 350000m),
        new("doctor.pham", "doctor.pham@hospital.vn", "Phạm Thu Hà", "0901000004", "Female", "BS004", 43, "BS.CKII", "Nhi khoa", 11, 300000m),
        new("doctor.vo", "doctor.vo@hospital.vn", "Võ Quốc Huy", "0901000005", "Male", "BS005", 33, "BS.CKI", "Tai Mũi Họng", 8, 250000m)
    ];

    private sealed record SampleDoctor(
        string Username, string Email, string FullName, string Phone, string Gender,
        string DoctorCode, int DepartmentId, string Degree, string Specialization,
        int ExperienceYears, decimal ConsultationFee);

    public static async Task SeedAsync(HospitalDbContext context, SeedOptions options)
    {
        await context.Database.MigrateAsync();

        // Quyền mặc định của các vai trò có sẵn (chỉ ghi lần đầu, sau đó admin tự quản lý).
        await backend.Authorization.RoleService.EnsureDefaultPermissionsAsync(context);

        await SeedDepartmentsAsync(context);
        await SeedServicesAsync(context);

        if (options.Enabled)
        {
            foreach (var (role, defaultFullName, account) in options.Accounts())
            {
                if (!account.IsConfigured)
                    continue;

                var user = await EnsureUserAsync(
                    context,
                    account.Username.Trim(),
                    account.ResolvedEmail,
                    string.IsNullOrWhiteSpace(account.FullName) ? defaultFullName : account.FullName.Trim(),
                    string.IsNullOrWhiteSpace(account.Phone) ? null : account.Phone.Trim(),
                    options.PasswordFor(account, role),
                    role == "PATIENT" ? "Male" : null);
                await EnsureUserRoleAsync(context, user.UserId, role);

                if (role == "DOCTOR")
                    await EnsureDoctorProfileAsync(context, user, MainDoctorProfile);
                else if (role == "PATIENT")
                    await EnsurePatientProfileAsync(context, user);
            }
        }

        if (options.Enabled && options.SampleData)
        {
            foreach (var sample in SampleDoctors)
            {
                var user = await EnsureUserAsync(
                    context, sample.Username, sample.Email, sample.FullName, sample.Phone,
                    options.PasswordFor(new SeedAccount(), "bác sĩ mẫu"), sample.Gender);
                await EnsureUserRoleAsync(context, user.UserId, "DOCTOR");
                await EnsureDoctorProfileAsync(context, user, sample);
            }

            await SeedDoctorSchedulesAsync(context);
            await SeedSampleMedicinesAsync(context, options);
            await SeedDemoInvoiceAsync(context, options);
        }

        if (options.ShouldSeedContent)
            await SeedContentAsync(context);
    }

    // =========================================================
    // TÀI KHOẢN VÀ HỒ SƠ
    // =========================================================

    private static async Task<User> EnsureUserAsync(
        HospitalDbContext context,
        string username,
        string email,
        string fullName,
        string? phone,
        string password,
        string? gender)
    {
        var user = await context.Users
            .FirstOrDefaultAsync(x => x.Username == username || x.Email == email);
        if (user != null)
            return user;

        user = new User
        {
            Username = username,
            Email = email,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(password),
            FullName = fullName,
            Phone = phone,
            Gender = gender,
            IsActive = true,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };
        context.Users.Add(user);
        await context.SaveChangesAsync();
        return user;
    }

    private static async Task EnsureUserRoleAsync(
        HospitalDbContext context,
        int userId,
        string roleName)
    {
        var role = await context.Roles
            .FirstOrDefaultAsync(x => x.RoleName == roleName);
        if (role == null)
            throw new InvalidOperationException($"Không tìm thấy role {roleName}.");

        var hasRole = await context.UserRoles
            .AnyAsync(x => x.UserId == userId && x.RoleId == role.RoleId);
        if (hasRole)
            return;

        context.UserRoles.Add(new UserRole
        {
            UserId = userId,
            RoleId = role.RoleId
        });
        await context.SaveChangesAsync();
    }

    private static async Task EnsureDoctorProfileAsync(HospitalDbContext context, User user, SampleDoctor profile)
    {
        if (await context.Doctors.AnyAsync(d => d.UserId == user.UserId))
            return;

        if (!await context.Departments.AnyAsync(d => d.DepartmentId == profile.DepartmentId))
            return;

        // Mã bác sĩ là duy nhất: nếu đã bị dùng (dữ liệu cũ) thì sinh mã theo UserId.
        var code = await context.Doctors.AnyAsync(d => d.DoctorCode == profile.DoctorCode)
            ? $"BS{user.UserId:D4}"
            : profile.DoctorCode;

        context.Doctors.Add(new Doctor
        {
            UserId = user.UserId,
            DepartmentId = profile.DepartmentId,
            DoctorCode = code,
            Degree = profile.Degree,
            Position = "Bác sĩ",
            Specialization = profile.Specialization,
            ExperienceYears = profile.ExperienceYears,
            Introduction =
                $"Bác sĩ chuyên khoa {profile.Specialization}, có nhiều năm kinh nghiệm trong khám và điều trị.",
            ConsultationFee = profile.ConsultationFee,
            IsActive = true,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        });
        await context.SaveChangesAsync();
    }

    private static async Task EnsurePatientProfileAsync(HospitalDbContext context, User user)
    {
        if (await context.Patients.AnyAsync(x => x.UserId == user.UserId))
            return;

        context.Patients.Add(new Patient
        {
            UserId = user.UserId,
            PatientCode = $"BN{user.UserId:D6}",
            BloodType = "O+",
            InsuranceNumber = "DEMO-INS-0001",
            CreatedAt = DateTime.UtcNow
        });
        await context.SaveChangesAsync();
    }

    // =========================================================
    // DỮ LIỆU MẪU
    // =========================================================

    /// <summary>Lịch sáng thứ 2 - thứ 6 (8:00 - 12:00) cho mọi bác sĩ đang hoạt động chưa có lịch.</summary>
    private static async Task SeedDoctorSchedulesAsync(HospitalDbContext context)
    {
        var doctors = await context.Doctors.Where(x => x.IsActive).ToListAsync();

        foreach (var doctor in doctors)
        {
            for (byte dayOfWeek = 1; dayOfWeek <= 5; dayOfWeek++)
            {
                var existing = await context.DoctorSchedules.AnyAsync(x =>
                    x.DoctorId == doctor.DoctorId &&
                    x.DayOfWeek == dayOfWeek &&
                    x.StartTime == new TimeSpan(8, 0, 0) &&
                    x.EndTime == new TimeSpan(12, 0, 0));
                if (existing)
                    continue;

                context.DoctorSchedules.Add(new DoctorSchedule
                {
                    DoctorId = doctor.DoctorId,
                    DayOfWeek = dayOfWeek,
                    StartTime = new TimeSpan(8, 0, 0),
                    EndTime = new TimeSpan(12, 0, 0),
                    DurationMinutes = 30,
                    Session = "Morning",
                    MaxPatients = 8,
                    IsActive = true,
                    Status = "Approved"
                });
            }
        }

        await context.SaveChangesAsync();
    }

    /// <summary>Vài loại thuốc thông dụng kèm một lô còn hạn để thử luồng kê đơn - cấp phát.</summary>
    private static async Task SeedSampleMedicinesAsync(HospitalDbContext context, SeedOptions options)
    {
        var pharmacistUsername = options.Pharmacist.Username.Trim();
        var pharmacist = string.IsNullOrEmpty(pharmacistUsername)
            ? null
            : await context.Users.FirstOrDefaultAsync(x => x.Username == pharmacistUsername);

        var medicines = new[]
        {
            new { Code = "MED-PARA500", Name = "Paracetamol 500mg", Unit = "viên", Price = 2000m },
            new { Code = "MED-AMOX500", Name = "Amoxicillin 500mg", Unit = "viên", Price = 3500m },
            new { Code = "MED-VITC500", Name = "Vitamin C 500mg", Unit = "viên", Price = 1500m },
            new { Code = "MED-ORESOL", Name = "Oresol", Unit = "gói", Price = 4000m }
        };

        foreach (var item in medicines)
        {
            var medicine = await context.Medicines.FirstOrDefaultAsync(x => x.MedicineCode == item.Code);
            if (medicine == null)
            {
                medicine = new Medicine
                {
                    MedicineCode = item.Code,
                    MedicineName = item.Name,
                    Unit = item.Unit,
                    Price = item.Price,
                    Description = "Thuốc mẫu (dữ liệu kiểm thử).",
                    IsActive = true
                };
                context.Medicines.Add(medicine);
                await context.SaveChangesAsync();
            }

            if (await context.MedicineBatches.AnyAsync(x => x.MedicineId == medicine.MedicineId))
                continue;

            var batch = new MedicineBatch
            {
                MedicineId = medicine.MedicineId,
                BatchNumber = $"{item.Code}-L1",
                ExpiryDate = DateTime.UtcNow.Date.AddYears(2),
                CostPrice = item.Price * 0.6m,
                QuantityOnHand = 500
            };
            context.MedicineBatches.Add(batch);
            await context.SaveChangesAsync();

            // Sổ kho: ghi nhận nhập đầu kỳ nếu có tài khoản dược sĩ để gắn người thực hiện.
            if (pharmacist != null)
            {
                context.StockTransactions.Add(new StockTransaction
                {
                    MedicineBatchId = batch.MedicineBatchId,
                    PerformedByUserId = pharmacist.UserId,
                    TransactionType = "IN",
                    Quantity = batch.QuantityOnHand,
                    Reason = "Nhập đầu kỳ (dữ liệu mẫu)"
                });
                await context.SaveChangesAsync();
            }
        }
    }

    /// <summary>Một lượt khám đã kết thúc + hóa đơn chưa thanh toán để thử luồng thu ngân.</summary>
    private static async Task SeedDemoInvoiceAsync(HospitalDbContext context, SeedOptions options)
    {
        var patientUsername = options.Patient.Username.Trim();
        var cashierUsername = options.Cashier.Username.Trim();
        var doctorUsername = options.Doctor.Username.Trim();
        if (patientUsername.Length == 0 || cashierUsername.Length == 0 || doctorUsername.Length == 0)
            return;

        var patient = await context.Patients
            .Include(x => x.User)
            .FirstOrDefaultAsync(x => x.User.Username == patientUsername);
        var cashier = await context.Users
            .FirstOrDefaultAsync(x => x.Username == cashierUsername);
        var doctor = await context.Doctors
            .Include(x => x.User)
            .FirstOrDefaultAsync(x => x.User.Username == doctorUsername);
        var service = await context.Services
            .FirstOrDefaultAsync(x => x.ServiceName == "Phòng khám Tim mạch");

        if (patient == null || cashier == null || doctor == null || service == null)
            return;

        var appointment = await context.Appointments
            .FirstOrDefaultAsync(x => x.AppointmentCode == "DEMO-BILL-001");

        if (appointment == null)
        {
            var appointmentDate = DateTime.Today.AddDays(1);
            var weekday = appointmentDate.DayOfWeek == DayOfWeek.Sunday
                ? (byte)7
                : (byte)appointmentDate.DayOfWeek;
            var schedule = await context.DoctorSchedules
                .FirstOrDefaultAsync(x =>
                    x.DoctorId == doctor.DoctorId &&
                    x.DayOfWeek == weekday &&
                    x.IsActive &&
                    x.Status == "Approved" &&
                    x.StartTime <= new TimeSpan(9, 0, 0) &&
                    x.EndTime >= new TimeSpan(9, 30, 0));

            if (schedule == null)
            {
                schedule = new DoctorSchedule
                {
                    DoctorId = doctor.DoctorId,
                    DayOfWeek = weekday,
                    StartTime = new TimeSpan(9, 0, 0),
                    EndTime = new TimeSpan(12, 0, 0),
                    DurationMinutes = 30,
                    Session = "Morning",
                    MaxPatients = 8,
                    IsActive = true,
                    Status = "Approved"
                };
                context.DoctorSchedules.Add(schedule);
                await context.SaveChangesAsync();
            }

            var slot = await context.AppointmentSlots
                .FirstOrDefaultAsync(x =>
                    x.ScheduleId == schedule.ScheduleId &&
                    x.SlotDate == appointmentDate &&
                    x.StartTime == new TimeSpan(9, 0, 0));

            if (slot == null)
            {
                slot = new AppointmentSlot
                {
                    ScheduleId = schedule.ScheduleId,
                    SlotDate = appointmentDate,
                    StartTime = new TimeSpan(9, 0, 0),
                    EndTime = new TimeSpan(9, 30, 0),
                    Status = "Booked",
                    MaxPatients = 1,
                    BookedCount = 1
                };
                context.AppointmentSlots.Add(slot);
                await context.SaveChangesAsync();
            }

            appointment = new Appointment
            {
                PatientId = patient.PatientId,
                DoctorId = doctor.DoctorId,
                DepartmentId = service.DepartmentId,
                ServiceId = service.ServiceId,
                SlotId = slot.SlotId,
                AppointmentCode = "DEMO-BILL-001",
                AppointmentDate = appointmentDate,
                Reason = "Khám tim mạch (dữ liệu kiểm thử)",
                Status = "Completed",
                CreatedAt = DateTime.UtcNow
            };
            context.Appointments.Add(appointment);
            await context.SaveChangesAsync();
        }

        var encounter = await context.Encounters
            .FirstOrDefaultAsync(x => x.AppointmentId == appointment.AppointmentId);
        if (encounter == null)
        {
            encounter = new Encounter
            {
                PatientId = patient.PatientId,
                AppointmentId = appointment.AppointmentId,
                DoctorId = doctor.DoctorId,
                DepartmentId = service.DepartmentId,
                Status = "Closed",
                CheckedInAt = DateTime.UtcNow.AddHours(-1),
                ClosedAt = DateTime.UtcNow
            };
            context.Encounters.Add(encounter);
            await context.SaveChangesAsync();
        }

        if (await context.Invoices.AnyAsync(x => x.EncounterId == encounter.EncounterId))
            return;

        context.Invoices.Add(new Invoice
        {
            EncounterId = encounter.EncounterId,
            PatientId = patient.PatientId,
            CashierUserId = cashier.UserId,
            InvoiceNumber = "INV-DEMO-UNPAID-001",
            Status = "Unpaid",
            TotalAmount = service.Price,
            CreatedAt = DateTime.UtcNow,
            Items = new List<InvoiceItem>
            {
                new()
                {
                    Description = service.ServiceName,
                    Quantity = 1,
                    UnitPrice = service.Price,
                    LineTotal = service.Price
                }
            }
        });
        await context.SaveChangesAsync();
    }

    // =========================================================
    // DỮ LIỆU THAM CHIẾU: KHOA
    // DepartmentId: 1 -> 43
    // =========================================================

    private static async Task SeedDepartmentsAsync(HospitalDbContext context)
    {
        var departments = new[]
        {
            new { Id = 1,  Name = "Khoa Cấp cứu" },
            new { Id = 2,  Name = "Khoa Chẩn đoán hình ảnh" },
            new { Id = 3,  Name = "Khoa Chấn thương chỉnh hình" },
            new { Id = 4,  Name = "Khoa Da liễu - Thẩm mỹ da" },
            new { Id = 5,  Name = "Khoa Dinh dưỡng, Tiết chế" },
            new { Id = 6,  Name = "Khoa Dược" },
            new { Id = 7,  Name = "Khoa Gây mê - Hồi sức" },
            new { Id = 8,  Name = "Khoa Giải phẫu bệnh" },
            new { Id = 9,  Name = "Khoa Hậu môn - Trực tràng" },
            new { Id = 10, Name = "Khoa Hô hấp" },
            new { Id = 11, Name = "Khoa Hoá trị ung thư" },
            new { Id = 12, Name = "Khoa Hồi sức tích cực" },
            new { Id = 13, Name = "Khoa Khám bệnh" },
            new { Id = 14, Name = "Khoa Khám sức khoẻ theo yêu cầu" },
            new { Id = 15, Name = "Khoa Kiểm soát nhiễm khuẩn" },
            new { Id = 16, Name = "Khoa Lão - Chăm sóc giảm nhẹ" },
            new { Id = 17, Name = "Khoa Lồng ngực - Mạch máu" },
            new { Id = 18, Name = "Khoa Mắt" },
            new { Id = 19, Name = "Khoa Ngoại Gan - Mật - Tuỵ" },
            new { Id = 20, Name = "Khoa Ngoại Thần kinh" },
            new { Id = 21, Name = "Khoa Ngoại Tiêu hoá" },
            new { Id = 22, Name = "Khoa Niệu học chức năng" },
            new { Id = 23, Name = "Khoa Nội cơ xương khớp" },
            new { Id = 24, Name = "Khoa Nội soi" },
            new { Id = 25, Name = "Khoa Nội thận - Thận nhân tạo" },
            new { Id = 26, Name = "Khoa Nội tiết" },
            new { Id = 27, Name = "Khoa Nội Tim mạch" },
            new { Id = 28, Name = "Khoa Phẫu thuật Hàm mặt - Răng hàm mặt" },
            new { Id = 29, Name = "Khoa Phẫu thuật Tim mạch" },
            new { Id = 30, Name = "Khoa Phụ sản" },
            new { Id = 31, Name = "Khoa Phục hồi chức năng" },
            new { Id = 32, Name = "Khoa Sơ sinh" },
            new { Id = 33, Name = "Khoa Tai Mũi Họng" },
            new { Id = 34, Name = "Khoa Tạo hình - Thẩm mỹ" },
            new { Id = 35, Name = "Khoa Thăm dò chức năng hô hấp" },
            new { Id = 36, Name = "Khoa Thần kinh" },
            new { Id = 37, Name = "Khoa Tiết niệu" },
            new { Id = 38, Name = "Khoa Tiêu hoá" },
            new { Id = 39, Name = "Khoa Tim mạch can thiệp" },
            new { Id = 40, Name = "Khoa Tuyến vú" },
            new { Id = 41, Name = "Khoa Vi sinh" },
            new { Id = 42, Name = "Khoa Xét nghiệm" },

            // Bổ sung vì có Phòng khám Nhi
            new { Id = 43, Name = "Khoa Nhi" }
        };

        var existingDepartments = await context.Departments
            .Where(department =>
                departments.Select(item => item.Id)
                    .Contains(department.DepartmentId))
            .ToDictionaryAsync(department => department.DepartmentId);

        foreach (var item in departments)
        {
            if (existingDepartments.TryGetValue(item.Id, out var existingDepartment))
            {
                existingDepartment.DepartmentName = item.Name;
                existingDepartment.Description = $"Thông tin về {item.Name}.";
                continue;
            }

            context.Departments.Add(new Department
            {
                DepartmentId = item.Id,
                DepartmentName = item.Name,
                Description = $"Thông tin về {item.Name}.",
                IsActive = true,
                CreatedAt = DateTime.Now,
                UpdatedAt = DateTime.Now
            });
        }

        await context.Database.OpenConnectionAsync();
        try
        {
            await context.Database.ExecuteSqlRawAsync(
                "SET IDENTITY_INSERT [dbo].[Departments] ON");

            await context.SaveChangesAsync();
        }
        finally
        {
            try
            {
                await context.Database.ExecuteSqlRawAsync(
                    "SET IDENTITY_INSERT [dbo].[Departments] OFF");
            }
            finally
            {
                await context.Database.CloseConnectionAsync();
            }
        }
    }

    // =========================================================
    // DỮ LIỆU THAM CHIẾU: DỊCH VỤ
    // 55 dịch vụ lấy theo danh sách bạn cung cấp
    // DepartmentId dùng trực tiếp ID của Departments
    // =========================================================

    private static async Task SeedServicesAsync(HospitalDbContext context)
    {
        var services = new[]
        {
            new { DepartmentId = 20, Name = "Phòng khám Bệnh lý cột sống", Price = 300000m, Duration = 30 },
            new { DepartmentId = 16, Name = "Phòng khám Chăm sóc giảm nhẹ", Price = 300000m, Duration = 30 },
            new { DepartmentId = 13, Name = "Phòng khám Chuyên gia (Tổng quát)", Price = 400000m, Duration = 30 },
            new { DepartmentId = 4,  Name = "Phòng khám Da liễu", Price = 300000m, Duration = 30 },
            new { DepartmentId = 23, Name = "Phòng khám Đau mạn tính", Price = 350000m, Duration = 30 },
            new { DepartmentId = 10, Name = "Phòng khám Dị ứng - Miễn dịch lâm sàng", Price = 300000m, Duration = 30 },
            new { DepartmentId = 19, Name = "Phòng khám Ghép gan nhi", Price = 400000m, Duration = 40 },
            new { DepartmentId = 9,  Name = "Phòng khám Hậu môn học", Price = 300000m, Duration = 30 },
            new { DepartmentId = 10, Name = "Phòng khám Hen - Bệnh phổi tắc nghẽn mạn tính", Price = 300000m, Duration = 30 },
            new { DepartmentId = 2,  Name = "Phòng khám Hình ảnh học can thiệp", Price = 500000m, Duration = 45 },
            new { DepartmentId = 11, Name = "Phòng khám Hóa trị", Price = 400000m, Duration = 30 },
            new { DepartmentId = 42, Name = "Phòng khám Huyết học", Price = 300000m, Duration = 30 },
            new { DepartmentId = 16, Name = "Phòng khám Lão khoa", Price = 300000m, Duration = 30 },
            new { DepartmentId = 17, Name = "Phòng khám Lồng ngực - Mạch máu", Price = 350000m, Duration = 30 },
            new { DepartmentId = 30, Name = "Phòng khám Mãn kinh", Price = 300000m, Duration = 30 },
            new { DepartmentId = 18, Name = "Phòng khám Mắt", Price = 300000m, Duration = 30 },
            new { DepartmentId = 37, Name = "Phòng khám Nam khoa", Price = 300000m, Duration = 30 },
            new { DepartmentId = 20, Name = "Phòng khám Ngoại thần kinh", Price = 400000m, Duration = 40 },
            new { DepartmentId = 29, Name = "Phòng khám Ngoại tim mạch", Price = 400000m, Duration = 40 },
            new { DepartmentId = 43, Name = "Phòng khám Nhi", Price = 250000m, Duration = 30 },
            new { DepartmentId = 22, Name = "Phòng khám Niệu học chức năng", Price = 300000m, Duration = 30 },
            new { DepartmentId = 23, Name = "Phòng khám Nội cơ xương khớp", Price = 300000m, Duration = 30 },
            new { DepartmentId = 25, Name = "Phòng khám Nội thận", Price = 300000m, Duration = 30 },
            new { DepartmentId = 26, Name = "Phòng khám Nội tiết", Price = 300000m, Duration = 30 },
            new { DepartmentId = 36, Name = "Phòng khám Parkinson và Rối loạn vận động", Price = 350000m, Duration = 30 },
            new { DepartmentId = 28, Name = "Phòng khám Phẫu thuật hàm mặt - Răng Hàm Mặt", Price = 350000m, Duration = 30 },
            new { DepartmentId = 10, Name = "Phòng khám Phổi", Price = 300000m, Duration = 30 },
            new { DepartmentId = 31, Name = "Phòng khám Phục hồi chức năng", Price = 250000m, Duration = 30 },
            new { DepartmentId = 30, Name = "Phòng khám Sản - Phụ khoa", Price = 300000m, Duration = 30 },
            new { DepartmentId = 30, Name = "Phòng khám Sàn chậu", Price = 300000m, Duration = 30 },
            new { DepartmentId = 30, Name = "Phòng khám Sản khoa - Chẩn đoán trước sinh", Price = 350000m, Duration = 40 },
            new { DepartmentId = 32, Name = "Phòng khám Sơ sinh", Price = 300000m, Duration = 30 },
            new { DepartmentId = 27, Name = "Phòng khám Suy tim", Price = 300000m, Duration = 30 },
            new { DepartmentId = 33, Name = "Phòng khám Tai Mũi Họng", Price = 250000m, Duration = 30 },
            new { DepartmentId = 36, Name = "Phòng khám Tâm thần kinh", Price = 300000m, Duration = 30 },
            new { DepartmentId = 34, Name = "Phòng khám Tạo hình - Thẩm mỹ", Price = 400000m, Duration = 30 },
            new { DepartmentId = 4,  Name = "Phòng khám Thẩm mỹ da", Price = 400000m, Duration = 30 },
            new { DepartmentId = 36, Name = "Phòng khám Thần kinh", Price = 300000m, Duration = 30 },
            new { DepartmentId = 36, Name = "Phòng khám Thần kinh chuyên sâu", Price = 400000m, Duration = 40 },
            new { DepartmentId = 32, Name = "Phòng khám Thần kinh nhi", Price = 300000m, Duration = 30 },
            new { DepartmentId = 25, Name = "Phòng khám Thận nhân tạo - Lọc màng bụng", Price = 500000m, Duration = 60 },
            new { DepartmentId = 13, Name = "Phòng khám Tiêm chủng", Price = 200000m, Duration = 20 },
            new { DepartmentId = 37, Name = "Phòng khám Tiết niệu", Price = 300000m, Duration = 30 },
            new { DepartmentId = 38, Name = "Phòng khám Tiêu hóa Gan mật", Price = 300000m, Duration = 30 },
            new { DepartmentId = 27, Name = "Phòng khám Tim mạch", Price = 300000m, Duration = 30 },
            new { DepartmentId = 13, Name = "Phòng khám Tổng quát", Price = 250000m, Duration = 30 },
            new { DepartmentId = 40, Name = "Phòng khám Ung bướu - Vú", Price = 350000m, Duration = 30 },
            new { DepartmentId = 19, Name = "Phòng khám Ung bướu Gan mật và Ghép gan", Price = 400000m, Duration = 40 },
            new { DepartmentId = 5,  Name = "Phòng khám và tư vấn dinh dưỡng", Price = 250000m, Duration = 30 },
            new { DepartmentId = 38, Name = "Phòng khám Viêm gan", Price = 300000m, Duration = 30 },
            new { DepartmentId = 23, Name = "Phòng khám Xương khớp", Price = 300000m, Duration = 30 },
            new { DepartmentId = 13, Name = "Phòng khám Y học gia đình", Price = 250000m, Duration = 30 },
            new { DepartmentId = 10, Name = "Phòng khám Y học giấc ngủ", Price = 300000m, Duration = 30 },
            new { DepartmentId = 3,  Name = "Phòng Tiểu phẫu", Price = 300000m, Duration = 30 },
            new { DepartmentId = 13, Name = "Phòng tư vấn Tâm lý", Price = 250000m, Duration = 30 }
        };

        foreach (var item in services)
        {
            var exists = await context.Services
                .AnyAsync(s => s.ServiceName == item.Name);

            if (exists)
                continue;

            var departmentExists = await context.Departments
                .AnyAsync(d => d.DepartmentId == item.DepartmentId);

            if (!departmentExists)
                continue;

            context.Services.Add(new Service
            {
                DepartmentId = item.DepartmentId,
                ServiceName = item.Name,
                Description = $"Dịch vụ {item.Name}.",
                Price = item.Price,
                DurationMinutes = item.Duration,
                IsActive = true
            });
        }

        await context.SaveChangesAsync();
    }
}
