using backend.Models;
using Microsoft.EntityFrameworkCore;

namespace backend.Data;

public static class DbSeeder
{
    public static async Task SeedAsync(HospitalDbContext context, bool seedDemoStaff = false)
    {
        await context.Database.MigrateAsync();

        await SeedDepartmentsAsync(context);
        await SeedPharmacistAsync(context);
        await SeedDoctorUsersAsync(context);
        await SeedDoctorsAsync(context);
        await SeedDoctorSchedulesAsync(context);
        await SeedServicesAsync(context);
        await SeedCashierAsync(context);
        await SeedDemoPatientAsync(context);
        await SeedDemoInvoiceAsync(context);

        if (seedDemoStaff)
        {
            await SeedStaffAsync(context, "receptionist.demo", "Lễ tân kiểm thử", "0901000011", "RECEPTIONIST");
            await SeedStaffAsync(context, "nurse.demo", "Điều dưỡng kiểm thử", "0901000012", "NURSE");
            await SeedStaffAsync(context, "technician.demo", "Kỹ thuật viên kiểm thử", "0901000013", "TECHNICIAN");
        }
    }

    private static async Task SeedStaffAsync(
        HospitalDbContext context,
        string username,
        string fullName,
        string phone,
        string roleName)
    {
        var email = $"{username}@hospital.vn";
        var user = await context.Users
            .FirstOrDefaultAsync(x => x.Username == username || x.Email == email);
        if (user == null)
        {
            user = new User
            {
                Username = username,
                Email = email,
                PasswordHash = BCrypt.Net.BCrypt.HashPassword("123456"),
                FullName = fullName,
                Phone = phone,
                IsActive = true,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };
            context.Users.Add(user);
            await context.SaveChangesAsync();
        }

        await EnsureUserRoleAsync(context, user.UserId, roleName);
    }

    private static async Task SeedPharmacistAsync(HospitalDbContext context)
    {
        const string username = "pharmacist";
        const string email = "pharmacist@hospital.vn";

        var user = await context.Users
            .Include(u => u.UserRoles)
            .FirstOrDefaultAsync(u => u.Username == username || u.Email == email);

        if (user == null)
        {
            user = new User
            {
                Username = username,
                Email = email,
                PasswordHash = BCrypt.Net.BCrypt.HashPassword("123456"),
                FullName = "Dược sĩ Hệ thống",
                Phone = "0901000009",
                IsActive = true,
                CreatedAt = DateTime.Now,
                UpdatedAt = DateTime.Now
            };
            context.Users.Add(user);
            await context.SaveChangesAsync();
        }
        else
        {
            user.IsActive = true;
        }

        var pharmacistRole = await context.Roles
            .FirstOrDefaultAsync(r => r.RoleName == "PHARMACIST");

        if (pharmacistRole == null)
            throw new InvalidOperationException("Không tìm thấy role PHARMACIST.");

        var hasRole = await context.UserRoles
            .AnyAsync(ur => ur.UserId == user.UserId && ur.RoleId == pharmacistRole.RoleId);

        if (!hasRole)
        {
            context.UserRoles.Add(new UserRole
            {
                UserId = user.UserId,
                RoleId = pharmacistRole.RoleId
            });
        }

        await context.SaveChangesAsync();
    }

    // =========================================================
    // 1. SEED DEPARTMENTS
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
    // 2. SEED DOCTOR USERS
    // =========================================================

    private static async Task SeedDoctorUsersAsync(HospitalDbContext context)
    {
        var doctorRole = await context.Roles
            .FirstOrDefaultAsync(role => role.RoleName == "DOCTOR");
        if (doctorRole == null)
        {
            throw new InvalidOperationException("Không tìm thấy role DOCTOR.");
        }

        var doctors = new[]
        {
            new
            {
                Username = "doctor.nguyen",
                Email = "doctor.nguyen@gmail.com",
                FullName = "Nguyễn Văn Minh",
                Phone = "0901000001",
                Gender = "Male"
            },
            new
            {
                Username = "doctor.tran",
                Email = "doctor.tran@gmail.com",
                FullName = "Trần Thị Lan",
                Phone = "0901000002",
                Gender = "Female"
            },
            new
            {
                Username = "doctor.le",
                Email = "doctor.le@gmail.com",
                FullName = "Lê Hoàng Nam",
                Phone = "0901000003",
                Gender = "Male"
            },
            new
            {
                Username = "doctor.pham",
                Email = "doctor.pham@gmail.com",
                FullName = "Phạm Thu Hà",
                Phone = "0901000004",
                Gender = "Female"
            },
            new
            {
                Username = "doctor.vo",
                Email = "doctor.vo@gmail.com",
                FullName = "Võ Quốc Huy",
                Phone = "0901000005",
                Gender = "Male"
            }
        };

        foreach (var doctor in doctors)
        {
            var user = await context.Users.FirstOrDefaultAsync(u =>
                u.Username == doctor.Username ||
                u.Email == doctor.Email);

            if (user == null)
            {
                user = new User
                {
                    Username = doctor.Username,
                    Email = doctor.Email,
                    PasswordHash = BCrypt.Net.BCrypt.HashPassword("123456"),
                    FullName = doctor.FullName,
                    Phone = doctor.Phone,
                    Gender = doctor.Gender,
                    IsActive = true,
                    CreatedAt = DateTime.Now,
                    UpdatedAt = DateTime.Now
                };
                context.Users.Add(user);
                await context.SaveChangesAsync();
            }

            var hasRole = await context.UserRoles
                .AnyAsync(userRole =>
                    userRole.UserId == user.UserId &&
                    userRole.RoleId == doctorRole.RoleId);
            if (!hasRole)
            {
                context.UserRoles.Add(new UserRole
                {
                    UserId = user.UserId,
                    RoleId = doctorRole.RoleId
                });
            }
        }

        await context.SaveChangesAsync();

        foreach (var doctor in doctors)
        {
            var user = await context.Users
                .FirstAsync(u => u.Username == doctor.Username);
            await EnsureUserRoleAsync(context, user.UserId, "DOCTOR");
        }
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

    private static async Task SeedCashierAsync(HospitalDbContext context)
    {
        const string username = "cashier.demo";
        const string email = "cashier.demo@hospital.vn";

        var user = await context.Users
            .FirstOrDefaultAsync(x => x.Username == username || x.Email == email);

        if (user == null)
        {
            user = new User
            {
                Username = username,
                Email = email,
                PasswordHash = BCrypt.Net.BCrypt.HashPassword("123456"),
                FullName = "Thu ngân kiểm thử",
                Phone = "0901000010",
                IsActive = true,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };
            context.Users.Add(user);
            await context.SaveChangesAsync();
        }
        else
        {
            user.IsActive = true;
            await context.SaveChangesAsync();
        }

        await EnsureUserRoleAsync(context, user.UserId, "CASHIER");
    }

    private static async Task SeedDemoPatientAsync(HospitalDbContext context)
    {
        const string username = "patient.demo";
        const string email = "patient.demo@hospital.vn";

        var user = await context.Users
            .FirstOrDefaultAsync(x => x.Username == username || x.Email == email);

        if (user == null)
        {
            user = new User
            {
                Username = username,
                Email = email,
                PasswordHash = BCrypt.Net.BCrypt.HashPassword("123456"),
                FullName = "Nguyễn Minh An",
                Phone = "0901000011",
                Gender = "Male",
                DateOfBirth = new DateTime(1995, 5, 12),
                Address = "Quận 1, TP. Hồ Chí Minh",
                IsActive = true,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };
            context.Users.Add(user);
            await context.SaveChangesAsync();
        }
        else
        {
            user.IsActive = true;
            await context.SaveChangesAsync();
        }

        await EnsureUserRoleAsync(context, user.UserId, "PATIENT");

        var patient = await context.Patients
            .FirstOrDefaultAsync(x => x.UserId == user.UserId);
        if (patient == null)
        {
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
    }

    private static async Task SeedDemoInvoiceAsync(HospitalDbContext context)
    {
        var patient = await context.Patients
            .Include(x => x.User)
            .FirstOrDefaultAsync(x => x.User.Username == "patient.demo");
        var cashier = await context.Users
            .FirstOrDefaultAsync(x => x.Username == "cashier.demo");
        var doctor = await context.Doctors
            .Include(x => x.User)
            .FirstOrDefaultAsync(x => x.User.Username == "doctor.nguyen");
        var service = await context.Services
            .FirstOrDefaultAsync(x => x.ServiceName == "Phòng khám Tim mạch");

        if (patient == null || cashier == null || doctor == null || service == null)
            throw new InvalidOperationException("Không đủ dữ liệu để tạo hóa đơn kiểm thử.");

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

        var invoice = new Invoice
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
        };
        context.Invoices.Add(invoice);
        await context.SaveChangesAsync();
    }

    // =========================================================
    // 3. SEED DOCTORS
    // =========================================================

    private static async Task SeedDoctorsAsync(HospitalDbContext context)
    {
        var doctorData = new[]
        {
            new
            {
                Username = "doctor.nguyen",
                DoctorCode = "BS001",
                DepartmentId = 27,
                Degree = "BS.CKII",
                Position = "Bác sĩ",
                Specialization = "Tim mạch",
                ExperienceYears = 15,
                ConsultationFee = 300000m
            },
            new
            {
                Username = "doctor.tran",
                DoctorCode = "BS002",
                DepartmentId = 30,
                Degree = "BS.CKII",
                Position = "Bác sĩ",
                Specialization = "Sản phụ khoa",
                ExperienceYears = 12,
                ConsultationFee = 300000m
            },
            new
            {
                Username = "doctor.le",
                DoctorCode = "BS003",
                DepartmentId = 21,
                Degree = "BS.CKII",
                Position = "Bác sĩ",
                Specialization = "Ngoại tiêu hoá",
                ExperienceYears = 10,
                ConsultationFee = 350000m
            },
            new
            {
                Username = "doctor.pham",
                DoctorCode = "BS004",
                DepartmentId = 43,
                Degree = "BS.CKII",
                Position = "Bác sĩ",
                Specialization = "Nhi khoa",
                ExperienceYears = 11,
                ConsultationFee = 300000m
            },
            new
            {
                Username = "doctor.vo",
                DoctorCode = "BS005",
                DepartmentId = 33,
                Degree = "BS.CKI",
                Position = "Bác sĩ",
                Specialization = "Tai Mũi Họng",
                ExperienceYears = 8,
                ConsultationFee = 250000m
            }
        };

        foreach (var data in doctorData)
        {
            var user = await context.Users
                .FirstOrDefaultAsync(u => u.Username == data.Username);

            if (user == null)
                continue;

            var exists = await context.Doctors
                .AnyAsync(d => d.UserId == user.UserId);

            if (exists)
                continue;

            var department = await context.Departments
                .FirstOrDefaultAsync(d => d.DepartmentId == data.DepartmentId);

            if (department == null)
                continue;

            context.Doctors.Add(new Doctor
            {
                UserId = user.UserId,
                DepartmentId = data.DepartmentId,
                DoctorCode = data.DoctorCode,
                Degree = data.Degree,
                Position = data.Position,
                Specialization = data.Specialization,
                ExperienceYears = data.ExperienceYears,
                Introduction =
                    $"Bác sĩ chuyên khoa {data.Specialization}, có nhiều năm kinh nghiệm trong khám và điều trị.",
                ConsultationFee = data.ConsultationFee,
                IsActive = true,
                CreatedAt = DateTime.Now,
                UpdatedAt = DateTime.Now
            });
        }

        await context.SaveChangesAsync();
    }

    // =========================================================
    // 4. SEED WEEKDAY DOCTOR SCHEDULES (25 schedules)
    // =========================================================

    private static async Task SeedDoctorSchedulesAsync(HospitalDbContext context)
    {
        var doctorUsernames = new[]
        {
            "doctor.nguyen",
            "doctor.tran",
            "doctor.le",
            "doctor.pham",
            "doctor.vo"
        };

        var doctors = await context.Doctors
            .Include(x => x.User)
            .Where(x => doctorUsernames.Contains(x.User.Username))
            .ToListAsync();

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
                {
                    continue;
                }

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

    // =========================================================
    // 5. SEED SERVICES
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