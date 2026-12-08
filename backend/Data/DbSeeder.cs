using backend.Models;
using Microsoft.EntityFrameworkCore;

namespace backend.Data;

/// <summary>
/// Seed dữ liệu khởi tạo.
/// - Luôn chạy: migration, danh mục khoa, danh mục dịch vụ (dữ liệu tham chiếu, không chứa tài khoản).
/// - Khi Seed:Enabled: mỗi vai trò một tài khoản lấy từ cấu hình (backend/.env), kèm hồ sơ bác sĩ / bệnh nhân.
/// - Khi Seed:SampleData: dữ liệu nghiệp vụ mẫu có khóa ổn định, không ghi đè nội dung người dùng.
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
            await SeedSampleBusinessBatchAsync(context, options);
        }

        if (options.ShouldSeedContent)
            await SeedContentAsync(context, options.Enabled && options.SampleData);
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

    private const int SampleBatchSize = 30;
    private const string SampleBatchPrefix = "SEED-BATCH-";

    private static async Task SeedSampleBusinessBatchAsync(
        HospitalDbContext context,
        SeedOptions options)
    {
        var services = await context.Services
            .AsNoTracking()
            .Where(x => x.IsActive)
            .OrderBy(x => x.ServiceId)
            .ToListAsync();
        if (services.Count == 0)
            return;

        var patientRoleId = await GetRoleIdAsync(context, "PATIENT");
        var doctorRoleId = await GetRoleIdAsync(context, "DOCTOR");
        await EnsureSampleBatchUsersAsync(context, options, patientRoleId, doctorRoleId, services);
        await SeedSampleMedicineBatchAsync(context);

        var doctors = await context.Doctors
            .Include(x => x.User)
            .Where(x => x.User.Username.StartsWith($"{SampleBatchPrefix}DOCTOR-"))
            .OrderBy(x => x.User.Username)
            .ToListAsync();
        var patients = await context.Patients
            .Include(x => x.User)
            .Where(x => x.User.Username.StartsWith($"{SampleBatchPrefix}PATIENT-"))
            .OrderBy(x => x.User.Username)
            .ToListAsync();

        for (var index = 1; index <= SampleBatchSize; index++)
        {
            var doctor = doctors.SingleOrDefault(x =>
                x.User.Username == SampleBatchUserName("DOCTOR", index));
            var patient = patients.SingleOrDefault(x =>
                x.User.Username == SampleBatchUserName("PATIENT", index));
            if (doctor == null || patient == null)
                continue;

            var service = services.FirstOrDefault(x => x.DepartmentId == doctor.DepartmentId);
            if (service == null)
                continue;

            var appointmentCode = $"{SampleBatchPrefix}APPT-{index:D3}";
            var appointment = await context.Appointments
                .Include(x => x.Slot)
                .FirstOrDefaultAsync(x => x.AppointmentCode == appointmentCode);
            var encounter = appointment == null
                ? null
                : await context.Encounters.FirstOrDefaultAsync(x => x.AppointmentId == appointment.AppointmentId);
            var appointmentDate = appointment == null || encounter == null
                ? DateTime.Today
                : appointment.AppointmentDate.Date;
            var dayOfWeek = DayOfWeekNumber(appointmentDate);
            var schedule = await context.DoctorSchedules.FirstOrDefaultAsync(x =>
                x.DoctorId == doctor.DoctorId &&
                (encounter == null || x.DayOfWeek == dayOfWeek) &&
                x.StartTime == new TimeSpan(13, 0, 0) &&
                x.EndTime == new TimeSpan(17, 0, 0) &&
                x.Session == "SampleBatch");
            if (schedule == null)
            {
                schedule = new DoctorSchedule
                {
                    DoctorId = doctor.DoctorId,
                    DayOfWeek = dayOfWeek,
                    StartTime = new TimeSpan(13, 0, 0),
                    EndTime = new TimeSpan(17, 0, 0),
                    DurationMinutes = 30,
                    Session = "SampleBatch",
                    MaxPatients = 1,
                    IsActive = true,
                    Status = "Approved"
                };
                context.DoctorSchedules.Add(schedule);
                await context.SaveChangesAsync();
            }
            else if (encounter == null && schedule.DayOfWeek != dayOfWeek)
            {
                schedule.DayOfWeek = dayOfWeek;
                await context.SaveChangesAsync();
            }

            if (encounter == null)
            {
                var slot = appointment?.Slot ?? await context.AppointmentSlots.FirstOrDefaultAsync(x =>
                    x.ScheduleId == schedule.ScheduleId &&
                    x.SlotDate == appointmentDate &&
                    x.StartTime == new TimeSpan(13, 0, 0));
                if (slot == null)
                {
                    slot = new AppointmentSlot
                    {
                        ScheduleId = schedule.ScheduleId,
                        SlotDate = appointmentDate,
                        StartTime = new TimeSpan(13, 0, 0),
                        EndTime = new TimeSpan(13, 30, 0),
                        Status = "Available",
                        MaxPatients = 1,
                        BookedCount = 0,
                        IsAutoGenerated = true
                    };
                    context.AppointmentSlots.Add(slot);
                }
                else if (appointment == null &&
                         await context.Appointments.AnyAsync(x => x.SlotId == slot.SlotId))
                {
                    continue;
                }

                slot.SlotDate = appointmentDate;
                slot.StartTime = new TimeSpan(13, 0, 0);
                slot.EndTime = new TimeSpan(13, 30, 0);
                slot.MaxPatients = 1;
                slot.BookedCount = 1;
                slot.Status = "Full";
                slot.IsAutoGenerated = true;

                if (appointment == null)
                {
                    appointment = new Appointment
                    {
                        PatientId = patient.PatientId,
                        DoctorId = doctor.DoctorId,
                        DepartmentId = doctor.DepartmentId,
                        ServiceId = service.ServiceId,
                        AppointmentCode = appointmentCode,
                        CreatedAt = DateTime.UtcNow,
                        Slot = slot
                    };
                    context.Appointments.Add(appointment);
                }

                appointment.AppointmentDate = appointmentDate;
                appointment.Reason = $"Lịch hẹn dữ liệu mẫu {appointmentCode}; đã check-in.";
                appointment.Status = "CheckedIn";
                if (encounter == null)
                {
                    encounter = new Encounter
                    {
                        PatientId = patient.PatientId,
                        Appointment = appointment,
                        DoctorId = doctor.DoctorId,
                        DepartmentId = doctor.DepartmentId,
                        Status = "Open",
                        CheckedInAt = DateTime.UtcNow
                    };
                    context.Encounters.Add(encounter);
                }

                await context.SaveChangesAsync();
            }
            else if (encounter.Status == "Open")
            {
                appointment!.Status = "CheckedIn";
                await context.SaveChangesAsync();
            }

            await EnsureSampleClinicalDataAsync(context, encounter!, appointment!, doctor, patient, doctors, index);
            await EnsureSampleAppointmentNotificationAsync(context, patient.UserId, appointment!);
        }
    }

    private static async Task EnsureSampleClinicalDataAsync(
        HospitalDbContext context,
        Encounter encounter,
        Appointment appointment,
        Doctor doctor,
        Patient patient,
        IReadOnlyList<Doctor> doctors,
        int index)
    {
        if (encounter.Status != "Open")
            return;

        var now = DateTime.UtcNow;
        var sampleKey = $"{SampleBatchPrefix}{index:D3}";
        var record = await context.MedicalRecords
            .FirstOrDefaultAsync(x => x.AppointmentId == appointment.AppointmentId);
        if (record != null &&
            record.Note?.Contains($"Dữ liệu lâm sàng giả lập {sampleKey}", StringComparison.Ordinal) != true)
            return;

        if (record == null)
        {
            record = new MedicalRecord
            {
                PatientId = patient.PatientId,
                DoctorId = doctor.DoctorId,
                AppointmentId = appointment.AppointmentId,
                EncounterId = encounter.EncounterId,
                DepartmentId = doctor.DepartmentId,
                Status = "Draft",
                VisitDate = appointment.AppointmentDate,
                Symptoms = "Triệu chứng mô phỏng, chỉ phục vụ kiểm thử.",
                Examination = "Kết quả khám mô phỏng, chỉ phục vụ kiểm thử.",
                Conclusion = "Kết luận mô phỏng; cần bác sĩ đánh giá.",
                Treatment = "Kế hoạch mô phỏng; không phải chỉ định thực.",
                Note = $"Dữ liệu lâm sàng giả lập {sampleKey}; không phải bệnh án thực."
            };
            context.MedicalRecords.Add(record);
            await context.SaveChangesAsync();
        }

        var diagnosisCode = $"{sampleKey}-DX";
        if (!await context.Diagnoses.AnyAsync(x =>
                x.MedicalRecordId == record.MedicalRecordId && x.DiagnosisCode == diagnosisCode))
        {
            context.Diagnoses.Add(new Diagnosis
            {
                MedicalRecordId = record.MedicalRecordId,
                DiagnosisCode = diagnosisCode,
                DiagnosisName = $"Chẩn đoán mẫu {index:D3}",
                Description = $"Dữ liệu chẩn đoán giả lập {sampleKey}; không phải chẩn đoán thực.",
                IsPrimary = true
            });
        }

        var medicine = await context.Medicines
            .FirstOrDefaultAsync(x => x.MedicineCode == $"{SampleBatchPrefix}MED-{index:D3}");
        if (medicine != null)
        {
            var prescriptionCode = $"{SampleBatchPrefix}RX-{index:D3}";
            var prescription = await context.Prescriptions
                .FirstOrDefaultAsync(x => x.PrescriptionCode == prescriptionCode);
            if (prescription == null)
            {
                prescription = new Prescription
                {
                    MedicalRecordId = record.MedicalRecordId,
                    DoctorId = doctor.DoctorId,
                    PatientId = patient.PatientId,
                    EncounterId = encounter.EncounterId,
                    PrescriptionCode = prescriptionCode,
                    PrescriptionDate = now,
                    Note = $"Đơn thuốc giả lập {sampleKey}; không phải chỉ định thực."
                };
                context.Prescriptions.Add(prescription);
                await context.SaveChangesAsync();
            }

            var instruction = $"Chỉ dùng để kiểm thử ({sampleKey}); không sử dụng như chỉ định y tế.";
            if (!await context.PrescriptionItems.AnyAsync(x =>
                    x.PrescriptionId == prescription.PrescriptionId &&
                    x.MedicineId == medicine.MedicineId &&
                    x.Instruction == instruction))
            {
                context.PrescriptionItems.Add(new PrescriptionItem
                {
                    PrescriptionId = prescription.PrescriptionId,
                    MedicineId = medicine.MedicineId,
                    Quantity = 1,
                    Dosage = "1 đơn vị",
                    Frequency = "1 lần/ngày",
                    Duration = "1 ngày",
                    Instruction = instruction
                });
            }
        }

        await context.SaveChangesAsync();

        var itemMarker = $"{SampleBatchPrefix}CLS-{index:D3}";
        var order = await context.ServiceOrders
            .Include(x => x.Items)
            .FirstOrDefaultAsync(x =>
                x.EncounterId == encounter.EncounterId &&
                x.Items.Any(item => item.Name.StartsWith(itemMarker)));
        if (order == null)
        {
            order = new ServiceOrder
            {
                EncounterId = encounter.EncounterId,
                DoctorId = doctor.DoctorId,
                Status = "Pending",
                CreatedAt = now
            };
            context.ServiceOrders.Add(order);
            await context.SaveChangesAsync();
        }

        var orderedType = index % 2 == 0 ? "Lab" : "Imaging";
        await EnsureSampleServiceOrderItemAsync(
            context,
            order,
            record,
            patient,
            itemMarker,
            orderedType,
            $"{itemMarker} - {(orderedType == "Lab" ? "xét nghiệm" : "hình ảnh")} mẫu",
            index,
            now);
        var standaloneType = orderedType == "Lab" ? "Imaging" : "Lab";
        await EnsureSampleStandaloneResultAsync(
            context,
            record,
            patient,
            itemMarker,
            standaloneType,
            now);

        var orderItems = await context.ServiceOrderItems
            .Where(x => x.ServiceOrderId == order.ServiceOrderId)
            .ToListAsync();
        var resultingOrderStatus = orderItems.All(x => x.Status is "Completed" or "Cancelled")
            ? orderItems.All(x => x.Status == "Cancelled") ? "Cancelled" : "Completed"
            : orderItems.Any(x => x.Status is "InProgress" or "Completed") ? "InProgress" : "Pending";
        if (order.Status is "Pending" or "InProgress")
        {
            order.Status = resultingOrderStatus;
        }

        await context.SaveChangesAsync();
        await EnsureSampleReferralAsync(context, encounter, doctors, sampleKey, index, now);
    }

    private static async Task EnsureSampleStandaloneResultAsync(
        HospitalDbContext context,
        MedicalRecord record,
        Patient patient,
        string itemMarker,
        string type,
        DateTime now)
    {
        if (type == "Lab")
        {
            var testName = $"{itemMarker} - xét nghiệm mẫu nguồn ngoài";
            if (await context.LabResults.AnyAsync(x =>
                    x.MedicalRecordId == record.MedicalRecordId &&
                    x.ServiceOrderItemId == null &&
                    x.TestName == testName))
                return;

            context.LabResults.Add(new LabResult
            {
                MedicalRecordId = record.MedicalRecordId,
                PatientId = patient.PatientId,
                TestName = testName,
                Result = "5.0",
                Unit = "mmol/L",
                ReferenceRange = "3.9-5.5",
                Conclusion = $"Kết quả giả lập {itemMarker} từ nguồn ngoài; không dùng làm chẩn đoán.",
                ResultDate = now.AddMinutes(-5)
            });
        }
        else
        {
            var imagingType = $"{itemMarker} - hình ảnh mẫu nguồn ngoài";
            if (await context.ImagingResults.AnyAsync(x =>
                    x.MedicalRecordId == record.MedicalRecordId &&
                    x.ServiceOrderItemId == null &&
                    x.ImagingType == imagingType))
                return;

            context.ImagingResults.Add(new ImagingResult
            {
                MedicalRecordId = record.MedicalRecordId,
                PatientId = patient.PatientId,
                ImagingType = imagingType,
                Description = $"Mô tả giả lập {itemMarker} từ nguồn ngoài; không phải ảnh y tế thực.",
                Conclusion = $"Kết quả giả lập {itemMarker} từ nguồn ngoài; không dùng làm chẩn đoán.",
                ResultDate = now.AddMinutes(-5)
            });
        }

        await context.SaveChangesAsync();
    }

    private static async Task EnsureSampleServiceOrderItemAsync(
        HospitalDbContext context,
        ServiceOrder order,
        MedicalRecord record,
        Patient patient,
        string itemMarker,
        string type,
        string name,
        int index,
        DateTime now)
    {
        var item = await context.ServiceOrderItems.FirstOrDefaultAsync(x =>
            x.ServiceOrderId == order.ServiceOrderId && x.Name == name);
        if (item == null)
        {
            item = new ServiceOrderItem
            {
                ServiceOrderId = order.ServiceOrderId,
                Type = type,
                Name = name,
                Status = "InProgress",
                OrderedAt = now,
                StartedAt = now
            };
            context.ServiceOrderItems.Add(item);
            await context.SaveChangesAsync();
        }
        else if (item.Status == "Cancelled")
        {
            return;
        }

        var hasResult = false;
        if (type == "Lab")
        {
            hasResult = await context.LabResults.AnyAsync(x => x.ServiceOrderItemId == item.ServiceOrderItemId);
            if (!hasResult)
            {
                context.LabResults.Add(new LabResult
                {
                    MedicalRecordId = record.MedicalRecordId,
                    ServiceOrderItemId = item.ServiceOrderItemId,
                    PatientId = patient.PatientId,
                    TestName = name,
                    Result = "5.0",
                    Unit = "mmol/L",
                    ReferenceRange = "3.9-5.5",
                    Conclusion = $"Kết quả giả lập {itemMarker}; không dùng làm chẩn đoán.",
                    ResultDate = now
                });
            }
        }
        else
        {
            hasResult = await context.ImagingResults.AnyAsync(x => x.ServiceOrderItemId == item.ServiceOrderItemId);
            if (!hasResult)
            {
                context.ImagingResults.Add(new ImagingResult
                {
                    MedicalRecordId = record.MedicalRecordId,
                    ServiceOrderItemId = item.ServiceOrderItemId,
                    PatientId = patient.PatientId,
                    ImagingType = name,
                    Description = $"Mô tả hình ảnh giả lập {itemMarker}; không phải ảnh y tế thực.",
                    Conclusion = $"Kết quả giả lập {itemMarker}; không dùng làm chẩn đoán.",
                    ResultDate = now
                });
            }
        }

        if (!hasResult)
        {
            item.StartedAt ??= now;
            item.CompletedAt ??= now;
            item.Status = "Completed";
        }
        await context.SaveChangesAsync();
    }

    private static async Task EnsureSampleReferralAsync(
        HospitalDbContext context,
        Encounter encounter,
        IReadOnlyList<Doctor> doctors,
        string sampleKey,
        int index,
        DateTime now)
    {
        if (encounter.Status != "Open")
            return;

        var reason = $"Chuyển khoa dữ liệu mẫu {sampleKey}; không phải chỉ định chuyển viện thực.";
        if (await context.EncounterReferrals.AnyAsync(x =>
                x.EncounterId == encounter.EncounterId && x.Reason == reason))
            return;

        var target = doctors
            .Where(x => x.IsActive && x.DoctorId != encounter.DoctorId &&
                        x.DepartmentId != encounter.DepartmentId)
            .OrderBy(x => x.User.Username)
            .FirstOrDefault();
        if (target == null)
            return;

        var source = doctors.FirstOrDefault(x => x.DoctorId == encounter.DoctorId);
        if (source == null)
            return;

        context.EncounterReferrals.Add(new EncounterReferral
        {
            EncounterId = encounter.EncounterId,
            FromDepartmentId = encounter.DepartmentId,
            ToDepartmentId = target.DepartmentId,
            FromDoctorId = encounter.DoctorId,
            ToDoctorId = target.DoctorId,
            CreatedByUserId = source.UserId,
            Reason = reason,
            CreatedAt = now
        });
        encounter.DepartmentId = target.DepartmentId;
        encounter.DoctorId = target.DoctorId;
        await context.SaveChangesAsync();
    }

    private static async Task<int> GetRoleIdAsync(HospitalDbContext context, string roleName)
    {
        var roleId = await context.Roles
            .Where(x => x.RoleName == roleName)
            .Select(x => (int?)x.RoleId)
            .FirstOrDefaultAsync();
        return roleId ?? throw new InvalidOperationException($"Không tìm thấy role {roleName}.");
    }

    private static async Task EnsureSampleBatchUsersAsync(
        HospitalDbContext context,
        SeedOptions options,
        int patientRoleId,
        int doctorRoleId,
        IReadOnlyList<Service> services)
    {
        var departments = services.Select(x => x.DepartmentId).Distinct().OrderBy(x => x).ToArray();
        var userNames = Enumerable.Range(1, SampleBatchSize)
            .SelectMany(index => new[]
            {
                SampleBatchUserName("PATIENT", index),
                SampleBatchUserName("DOCTOR", index)
            })
            .ToArray();
        var existingUsers = await context.Users
            .Where(x => userNames.Contains(x.Username))
            .ToDictionaryAsync(x => x.Username);
        var password = options.PasswordFor(new SeedAccount(), "tài khoản mẫu");
        var now = DateTime.UtcNow;

        for (var index = 1; index <= SampleBatchSize; index++)
        {
            var departmentId = departments[(index - 1) % departments.Length];
            var patientUserName = SampleBatchUserName("PATIENT", index);
            var doctorUserName = SampleBatchUserName("DOCTOR", index);
            if (!existingUsers.ContainsKey(patientUserName))
            {
                var email = SampleBatchEmail("patient", index);
                if (await context.Users.AnyAsync(x => x.Email == email))
                    throw new InvalidOperationException($"Email seed đã được tài khoản khác sử dụng: {email}.");

                var user = NewSampleBatchUser(patientUserName, email, $"Bệnh nhân mẫu {index:D3}", password, now);
                context.Users.Add(user);
                existingUsers.Add(patientUserName, user);
            }

            if (!existingUsers.ContainsKey(doctorUserName))
            {
                var email = SampleBatchEmail("doctor", index);
                if (await context.Users.AnyAsync(x => x.Email == email))
                    throw new InvalidOperationException($"Email seed đã được tài khoản khác sử dụng: {email}.");

                var user = NewSampleBatchUser(doctorUserName, email, $"Bác sĩ mẫu {index:D3}", password, now);
                context.Users.Add(user);
                existingUsers.Add(doctorUserName, user);
            }
        }

        await context.SaveChangesAsync();

        for (var index = 1; index <= SampleBatchSize; index++)
        {
            var departmentId = departments[(index - 1) % departments.Length];
            var patientUserName = SampleBatchUserName("PATIENT", index);
            var doctorUserName = SampleBatchUserName("DOCTOR", index);
            var doctor = await context.Doctors
                .FirstOrDefaultAsync(x => x.UserId == existingUsers[doctorUserName].UserId);
            if (doctor == null)
            {
                var doctorCode = $"SBD{index:D3}";
                if (await context.Doctors.AnyAsync(x => x.DoctorCode == doctorCode))
                    doctorCode = $"SBD{existingUsers[doctorUserName].UserId:D6}";

                context.Doctors.Add(new Doctor
                {
                    UserId = existingUsers[doctorUserName].UserId,
                    DepartmentId = departmentId,
                    DoctorCode = doctorCode,
                    Degree = "Bác sĩ",
                    Position = "Bác sĩ",
                    Specialization = services.First(x => x.DepartmentId == departmentId).ServiceName,
                    ExperienceYears = 5 + (index % 16),
                    Introduction = "Hồ sơ bác sĩ mẫu dùng cho dữ liệu thử nghiệm.",
                    ConsultationFee = 250000m + (index % 4) * 50000m,
                    IsActive = true,
                    CreatedAt = now,
                    UpdatedAt = now
                });
            }

            var patient = await context.Patients
                .FirstOrDefaultAsync(x => x.UserId == existingUsers[patientUserName].UserId);
            if (patient == null)
            {
                var patientCode = $"SBP{index:D3}";
                if (await context.Patients.AnyAsync(x => x.PatientCode == patientCode))
                    patientCode = $"SBP{existingUsers[patientUserName].UserId:D6}";

                context.Patients.Add(new Patient
                {
                    UserId = existingUsers[patientUserName].UserId,
                    PatientCode = patientCode,
                    CreatedAt = now
                });
            }
        }

        await context.SaveChangesAsync();

        var userIds = existingUsers.Values.Select(x => x.UserId).ToArray();
        var existingRoles = await context.UserRoles
            .Where(x => userIds.Contains(x.UserId) &&
                (x.RoleId == patientRoleId || x.RoleId == doctorRoleId))
            .Select(x => new { x.UserId, x.RoleId })
            .ToListAsync();
        var existingRoleKeys = existingRoles.Select(x => (x.UserId, x.RoleId)).ToHashSet();
        for (var index = 1; index <= SampleBatchSize; index++)
        {
            var patientUser = existingUsers[SampleBatchUserName("PATIENT", index)];
            var doctorUser = existingUsers[SampleBatchUserName("DOCTOR", index)];
            if (existingRoleKeys.Add((patientUser.UserId, patientRoleId)))
                context.UserRoles.Add(new UserRole { UserId = patientUser.UserId, RoleId = patientRoleId });
            if (existingRoleKeys.Add((doctorUser.UserId, doctorRoleId)))
                context.UserRoles.Add(new UserRole { UserId = doctorUser.UserId, RoleId = doctorRoleId });
        }

        await context.SaveChangesAsync();
    }

    private static User NewSampleBatchUser(
        string username,
        string email,
        string fullName,
        string password,
        DateTime createdAt) =>
        new()
        {
            Username = username,
            Email = email,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(password),
            FullName = fullName,
            Gender = "Female",
            IsActive = true,
            CreatedAt = createdAt,
            UpdatedAt = createdAt
        };

    private static string SampleBatchUserName(string type, int index) =>
        $"{SampleBatchPrefix}{type}-{index:D3}";

    private static string SampleBatchEmail(string type, int index) =>
        $"{SampleBatchPrefix.ToLowerInvariant()}{type.ToLowerInvariant()}-{index:D3}@hospital.vn";

    private static byte DayOfWeekNumber(DateTime date)
    {
        return date.DayOfWeek == DayOfWeek.Sunday ? (byte)7 : (byte)date.DayOfWeek;
    }

    private static async Task EnsureSampleAppointmentNotificationAsync(
        HospitalDbContext context,
        int userId,
        Appointment appointment)
    {
        var existing = await context.Notifications.FirstOrDefaultAsync(x =>
            x.Type == "SampleData" &&
            x.UserId == userId &&
            x.ReferenceId == appointment.AppointmentId);
        if (existing != null)
        {
            var oldSeedMessage = $"Lịch hẹn {appointment.AppointmentCode} đang chờ xác nhận.";
            if (existing.Title == "Lịch hẹn mẫu đã được tạo" && existing.Message == oldSeedMessage)
            {
                existing.Title = "Lượt khám mẫu đã sẵn sàng";
                existing.Message = $"Lịch hẹn {appointment.AppointmentCode} được liên kết với lượt khám dữ liệu mẫu.";
                await context.SaveChangesAsync();
            }
            return;
        }

        context.Notifications.Add(new Notification
        {
            UserId = userId,
            Title = "Lượt khám mẫu đã sẵn sàng",
            Message = $"Lịch hẹn {appointment.AppointmentCode} được liên kết với lượt khám dữ liệu mẫu.",
            Type = "SampleData",
            ReferenceId = appointment.AppointmentId,
            IsRead = false,
            CreatedAt = DateTime.UtcNow
        });
        await context.SaveChangesAsync();
    }

    private static async Task SeedSampleMedicineBatchAsync(HospitalDbContext context)
    {
        for (var index = 1; index <= SampleBatchSize; index++)
        {
            var medicineCode = $"{SampleBatchPrefix}MED-{index:D3}";
            var medicine = await context.Medicines
                .FirstOrDefaultAsync(x => x.MedicineCode == medicineCode);
            if (medicine == null)
            {
                medicine = new Medicine
                {
                    MedicineCode = medicineCode,
                    MedicineName = $"Thuốc mẫu {index:D3}",
                    Unit = index % 2 == 0 ? "viên" : "hộp",
                    Description = "Thuốc mẫu; số lượng tồn ban đầu bằng không.",
                    Price = 1000m + index * 500m,
                    IsActive = true
                };
                context.Medicines.Add(medicine);
                await context.SaveChangesAsync();
            }

            if (!await context.InventoryMedicines.AnyAsync(x => x.MedicineId == medicine.MedicineId))
            {
                context.InventoryMedicines.Add(new InventoryMedicine
                {
                    MedicineId = medicine.MedicineId,
                    MinimumStock = 10,
                    TrackExpiry = true
                });
            }

            var batchNumber = $"{SampleBatchPrefix}STOCK-{index:D3}";
            if (!await context.MedicineBatches.AnyAsync(x =>
                    x.MedicineId == medicine.MedicineId && x.BatchNumber == batchNumber))
            {
                context.MedicineBatches.Add(new MedicineBatch
                {
                    MedicineId = medicine.MedicineId,
                    BatchNumber = batchNumber,
                    ExpiryDate = DateTime.UtcNow.Date.AddYears(2),
                    CostPrice = medicine.Price * 0.6m,
                    QuantityOnHand = 0,
                    IsActive = true
                });
            }

            await context.SaveChangesAsync();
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
