using Microsoft.EntityFrameworkCore;
using backend.Models;

namespace backend.Data;

public class HospitalDbContext : DbContext
{
    public HospitalDbContext(DbContextOptions<HospitalDbContext> options)
        : base(options)
    {
    }

    // =========================
    // DbSets
    // =========================

    public DbSet<User> Users => Set<User>();
    public DbSet<Role> Roles => Set<Role>();
    public DbSet<UserRole> UserRoles => Set<UserRole>();

    public DbSet<Patient> Patients => Set<Patient>();
    public DbSet<Doctor> Doctors => Set<Doctor>();
    public DbSet<Department> Departments => Set<Department>();
    public DbSet<Service> Services => Set<Service>();

    public DbSet<DoctorSchedule> DoctorSchedules => Set<DoctorSchedule>();
    public DbSet<StaffShiftSchedule> StaffShiftSchedules => Set<StaffShiftSchedule>();
    public DbSet<AppointmentSlot> AppointmentSlots => Set<AppointmentSlot>();
    public DbSet<Appointment> Appointments => Set<Appointment>();

    public DbSet<MedicalRecord> MedicalRecords => Set<MedicalRecord>();
    public DbSet<Diagnosis> Diagnoses => Set<Diagnosis>();

    public DbSet<Medicine> Medicines => Set<Medicine>();
    public DbSet<Prescription> Prescriptions => Set<Prescription>();
    public DbSet<PrescriptionItem> PrescriptionItems => Set<PrescriptionItem>();

    public DbSet<LabResult> LabResults => Set<LabResult>();
    public DbSet<ImagingResult> ImagingResults => Set<ImagingResult>();
    public DbSet<ServiceOrder> ServiceOrders => Set<ServiceOrder>();
    public DbSet<ServiceOrderItem> ServiceOrderItems => Set<ServiceOrderItem>();

    public DbSet<News> News => Set<News>();
    public DbSet<HealthArticle> HealthArticles => Set<HealthArticle>();
    public DbSet<Notification> Notifications => Set<Notification>();
    public DbSet<Encounter> Encounters => Set<Encounter>();
    public DbSet<EncounterQrToken> EncounterQrTokens => Set<EncounterQrToken>();
    public DbSet<EncounterAccessLog> EncounterAccessLogs => Set<EncounterAccessLog>();
    public DbSet<EncounterReferral> EncounterReferrals => Set<EncounterReferral>();
    public DbSet<InventoryMedicine> InventoryMedicines => Set<InventoryMedicine>();
    public DbSet<MedicineBatch> MedicineBatches => Set<MedicineBatch>();
    public DbSet<StockTransaction> StockTransactions => Set<StockTransaction>();
    public DbSet<Dispensation> Dispensations => Set<Dispensation>();
    public DbSet<DispensationItem> DispensationItems => Set<DispensationItem>();
    public DbSet<Invoice> Invoices => Set<Invoice>();
    public DbSet<InvoiceItem> InvoiceItems => Set<InvoiceItem>();
    public DbSet<Payment> Payments => Set<Payment>();
    public DbSet<PaymentTransaction> PaymentTransactions => Set<PaymentTransaction>();
    public DbSet<RolePermission> RolePermissions => Set<RolePermission>();
    public DbSet<EmployeeSalary> EmployeeSalaries => Set<EmployeeSalary>();
    public DbSet<PayrollPeriod> PayrollPeriods => Set<PayrollPeriod>();
    public DbSet<PayrollItem> PayrollItems => Set<PayrollItem>();
    public DbSet<Expense> Expenses => Set<Expense>();


    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);


        // =========================================================
        // 1. USER
        // =========================================================

        modelBuilder.Entity<User>(entity =>
        {
            entity.HasKey(x => x.UserId);

            entity.Property(x => x.Username)
                .HasMaxLength(50)
                .IsRequired();

            entity.Property(x => x.Email)
                .HasMaxLength(100)
                .IsRequired();

            entity.Property(x => x.PasswordHash)
                .HasMaxLength(255)
                .IsRequired();

            entity.Property(x => x.FullName)
                .HasMaxLength(100)
                .IsRequired();

            entity.Property(x => x.Phone)
                .HasMaxLength(15);

            entity.Property(x => x.AvatarUrl)
                .HasMaxLength(500);

            entity.Property(x => x.Gender)
                .HasMaxLength(10);

            entity.Property(x => x.DateOfBirth)
                .HasColumnType("date");

            entity.Property(x => x.Address)
                .HasMaxLength(255);

            entity.Property(x => x.UpdatedAt)
                .HasColumnType("datetime2");

            entity.Property(x => x.CreatedAt)
                .HasDefaultValueSql("GETDATE()");

            entity.Property(x => x.IsActive)
                .HasDefaultValue(true);

            entity.HasIndex(x => x.Username)
                .IsUnique();

            entity.HasIndex(x => x.Email)
                .IsUnique();

            entity.Property(x => x.PasswordResetTokenHash)
                .HasMaxLength(255);

            entity.Property(x => x.PasswordResetTokenExpiry);
        });


        // =========================================================
        // 2. ROLE
        // =========================================================

        modelBuilder.Entity<Role>(entity =>
        {
            entity.HasKey(x => x.RoleId);

            entity.Property(x => x.RoleName)
                .HasMaxLength(50)
                .IsRequired();

            entity.Property(x => x.Description)
                .HasMaxLength(255);

            entity.HasIndex(x => x.RoleName)
                .IsUnique();
        });


        // =========================================================
        // 3. USER ROLE
        // =========================================================

        modelBuilder.Entity<UserRole>(entity =>
        {
            entity.HasKey(x => new
            {
                x.UserId,
                x.RoleId
            });

            entity.HasOne(x => x.User)
                .WithMany(x => x.UserRoles)
                .HasForeignKey(x => x.UserId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(x => x.Role)
                .WithMany(x => x.UserRoles)
                .HasForeignKey(x => x.RoleId)
                .OnDelete(DeleteBehavior.Restrict);
        });


        // =========================================================
        // 4. PATIENT
        // =========================================================

        modelBuilder.Entity<Patient>(entity =>
        {
            entity.HasKey(x => x.PatientId);

            entity.Property(x => x.PatientCode)
                .HasMaxLength(20)
                .IsRequired();

            entity.Property(x => x.CCCD)
                .HasMaxLength(20);

            entity.Property(x => x.EmergencyContact)
                .HasMaxLength(100);

            entity.Property(x => x.EmergencyPhone)
                .HasMaxLength(15);

            entity.Property(x => x.InsuranceNumber)
                .HasMaxLength(30);

            entity.Property(x => x.BloodType)
                .HasMaxLength(5);

            entity.Property(x => x.CreatedAt)
                .HasDefaultValueSql("GETDATE()");

            entity.HasIndex(x => x.PatientCode)
                .IsUnique();

            // CCCD có thể NULL và vẫn cho phép nhiều bệnh nhân NULL
            entity.HasIndex(x => x.CCCD)
                .IsUnique()
                .HasFilter("[CCCD] IS NOT NULL");

            entity.HasOne(x => x.User)
                .WithOne(x => x.Patient)
                .HasForeignKey<Patient>(x => x.UserId)
                .OnDelete(DeleteBehavior.Restrict);
        });


        // =========================================================
        // 5. DEPARTMENT
        // =========================================================

        modelBuilder.Entity<Department>(entity =>
        {
            entity.HasKey(x => x.DepartmentId);

            entity.Property(x => x.DepartmentName)
                .HasMaxLength(150)
                .IsRequired();

            entity.Property(x => x.ImageUrl)
                .HasMaxLength(500);

            entity.Property(x => x.IsActive)
                .HasDefaultValue(true);

            entity.Property(x => x.CreatedAt)
.HasDefaultValueSql("GETDATE()");

            entity.Property(x => x.UpdatedAt);
        });


        // =========================================================
        // 6. DOCTOR
        // =========================================================

        modelBuilder.Entity<Doctor>(entity =>
        {
            entity.HasKey(x => x.DoctorId);

            entity.Property(x => x.DoctorCode)
                .HasMaxLength(20)
                .IsRequired();

            entity.Property(x => x.Degree)
                .HasMaxLength(100);

            entity.Property(x => x.Position)
                .HasMaxLength(100);

            entity.Property(x => x.Specialization)
                .HasMaxLength(255);

            entity.Property(x => x.ConsultationFee)
                .HasColumnType("decimal(18,2)");

            entity.Property(x => x.IsActive)
                .HasDefaultValue(true);

            entity.HasIndex(x => x.DoctorCode)
                .IsUnique();

            entity.HasOne(x => x.User)
                .WithOne(x => x.Doctor)
                .HasForeignKey<Doctor>(x => x.UserId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(x => x.Department)
                .WithMany(x => x.Doctors)
                .HasForeignKey(x => x.DepartmentId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.Property(x => x.CreatedAt)
.HasDefaultValueSql("GETDATE()");

            entity.Property(x => x.UpdatedAt);
        });


        // =========================================================
        // 7. SERVICE
        // =========================================================

        modelBuilder.Entity<Service>(entity =>
        {
            entity.HasKey(x => x.ServiceId);

            entity.Property(x => x.ServiceName)
                .HasMaxLength(200)
                .IsRequired();

            entity.Property(x => x.Price)
                .HasColumnType("decimal(18,2)");

            entity.Property(x => x.IsActive)
                .HasDefaultValue(true);

            entity.HasOne(x => x.Department)
                .WithMany(x => x.Services)
                .HasForeignKey(x => x.DepartmentId)
                .OnDelete(DeleteBehavior.Restrict);
        });


        // =========================================================
        // 8. DOCTOR SCHEDULE
        // =========================================================

        modelBuilder.Entity<DoctorSchedule>(entity =>
        {
            entity.HasKey(x => x.ScheduleId);

            entity.Property(x => x.Session)
                .HasMaxLength(20);

            entity.Property(x => x.MaxPatients)
                .HasDefaultValue(20);

            entity.Property(x => x.IsActive)
                .HasDefaultValue(true);

            entity.Property(x => x.Status)
                .HasMaxLength(20)
                .HasDefaultValue("Approved");

            entity.Property(x => x.RejectionReason)
                .HasMaxLength(500);

            entity.Property(x => x.StartTime)
                .HasColumnType("time");

            entity.Property(x => x.EndTime)
                .HasColumnType("time");

            entity.Property(x => x.DurationMinutes)
                .HasDefaultValue(30);

            entity.HasOne(x => x.Doctor)
                .WithMany(x => x.DoctorSchedules)
                .HasForeignKey(x => x.DoctorId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<StaffShiftSchedule>(entity =>
        {
            entity.HasKey(x => x.StaffShiftScheduleId);
            entity.HasIndex(x => new { x.StaffUserId, x.WorkDate });
            entity.Property(x => x.WorkArea).HasMaxLength(150);
            entity.Property(x => x.TaskDetails).HasMaxLength(1000);
            entity.Property(x => x.StaffNote).HasMaxLength(500);
            entity.Property(x => x.HrNote).HasMaxLength(500);
            entity.Property(x => x.Status).HasMaxLength(20).IsRequired();
            entity.HasOne(x => x.StaffUser)
                .WithMany()
                .HasForeignKey(x => x.StaffUserId)
                .OnDelete(DeleteBehavior.Restrict);
        });


        // =========================================================
        // 9. APPOINTMENT SLOT
        // =========================================================

        modelBuilder.Entity<AppointmentSlot>(entity =>
        {
            // QUAN TRỌNG:
            // Fix lỗi:
            // "The entity type 'AppointmentSlot' requires a primary key"

            entity.HasKey(x => x.SlotId);

            entity.Property(x => x.SlotDate)
                .HasColumnType("date");

            entity.Property(x => x.StartTime)
                .HasColumnType("time");

            entity.Property(x => x.EndTime)
                .HasColumnType("time");

            entity.Property(x => x.Status)
                .HasMaxLength(20)
                .HasDefaultValue("Available");

            entity.Property(x => x.MaxPatients)
                .HasDefaultValue(1);

            entity.Property(x => x.BookedCount)
                .HasDefaultValue(0);

            entity.Property(x => x.IsAutoGenerated)
                .HasDefaultValue(false);

            entity.HasOne(x => x.Schedule)
                .WithMany(x => x.AppointmentSlots)
                .HasForeignKey(x => x.ScheduleId)
                .OnDelete(DeleteBehavior.Restrict);
        });


        // =========================================================
        // 10. APPOINTMENT
        // =========================================================

        modelBuilder.Entity<Appointment>(entity =>
        {
            entity.HasKey(x => x.AppointmentId);

            entity.Property(x => x.AppointmentCode)
                .HasMaxLength(30)
                .IsRequired();

            entity.Property(x => x.AppointmentDate)
                .HasColumnType("date");

            entity.Property(x => x.Status)
                .HasMaxLength(30)
                .HasDefaultValue("Pending");

            entity.Property(x => x.CreatedAt)
                .HasDefaultValueSql("GETDATE()");

            entity.HasIndex(x => x.AppointmentCode)
                .IsUnique();

            // Patient
            entity.HasOne(x => x.Patient)
                .WithMany(x => x.Appointments)
                .HasForeignKey(x => x.PatientId)
                .OnDelete(DeleteBehavior.Restrict);

            // Doctor
            entity.HasOne(x => x.Doctor)
                .WithMany(x => x.Appointments)
                .HasForeignKey(x => x.DoctorId)
                .OnDelete(DeleteBehavior.Restrict);

            // Department
            entity.HasOne(x => x.Department)
                .WithMany(x => x.Appointments)
                .HasForeignKey(x => x.DepartmentId)
                .OnDelete(DeleteBehavior.Restrict);

            // Service
            entity.HasOne(x => x.Service)
                .WithMany(x => x.Appointments)
                .HasForeignKey(x => x.ServiceId)
                .IsRequired(false)
                .OnDelete(DeleteBehavior.Restrict);

            // Slot
            entity.HasOne(x => x.Slot)
                .WithMany(x => x.Appointments)
                .HasForeignKey(x => x.SlotId)
                .OnDelete(DeleteBehavior.Restrict);
        });


        // =========================================================
        // 11. MEDICAL RECORD
        // =========================================================

        modelBuilder.Entity<MedicalRecord>(entity =>
        {
            entity.HasKey(x => x.MedicalRecordId);

            entity.Property(x => x.VisitDate)
                .HasDefaultValueSql("GETDATE()");

            // 1 Appointment = 1 MedicalRecord
            entity.HasIndex(x => x.AppointmentId)
                .IsUnique();

            entity.HasOne(x => x.Patient)
                .WithMany(x => x.MedicalRecords)
                .HasForeignKey(x => x.PatientId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(x => x.Doctor)
                .WithMany(x => x.MedicalRecords)
                .HasForeignKey(x => x.DoctorId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(x => x.Appointment)
                .WithOne(x => x.MedicalRecord)
                .HasForeignKey<MedicalRecord>(x => x.AppointmentId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(x => x.Encounter)
                .WithMany()
                .HasForeignKey(x => x.EncounterId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(x => x.Department)
                .WithMany()
                .HasForeignKey(x => x.DepartmentId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.Property(x => x.Status).HasMaxLength(30).HasDefaultValue("Draft");
        });


        // =========================================================
        // 12. DIAGNOSIS
        // =========================================================

        modelBuilder.Entity<Diagnosis>(entity =>
        {
            entity.HasKey(x => x.DiagnosisId);

            entity.Property(x => x.DiagnosisCode)
                .HasMaxLength(20);

            entity.Property(x => x.DiagnosisName)
                .HasMaxLength(255)
                .IsRequired();

            entity.Property(x => x.IsPrimary)
                .HasDefaultValue(false);

            entity.HasOne(x => x.MedicalRecord)
                .WithMany(x => x.Diagnoses)
                .HasForeignKey(x => x.MedicalRecordId)
                .OnDelete(DeleteBehavior.Restrict);
        });


        // =========================================================
        // 13. MEDICINE
        // =========================================================

        modelBuilder.Entity<Medicine>(entity =>
        {
            entity.HasKey(x => x.MedicineId);

            entity.Property(x => x.MedicineCode)
                .HasMaxLength(30)
                .IsRequired();

            entity.Property(x => x.MedicineName)
                .HasMaxLength(200)
                .IsRequired();

            entity.Property(x => x.Unit)
                .HasMaxLength(30)
                .IsRequired();

            entity.Property(x => x.Price)
                .HasColumnType("decimal(18,2)");

            entity.Property(x => x.IsActive)
                .HasDefaultValue(true);

            entity.HasIndex(x => x.MedicineCode)
                .IsUnique();
        });


        // =========================================================
        // 14. PRESCRIPTION
        // =========================================================

        modelBuilder.Entity<Prescription>(entity =>
        {
            entity.HasKey(x => x.PrescriptionId);

            entity.Property(x => x.PrescriptionCode)
                .HasMaxLength(30)
                .IsRequired();

            entity.Property(x => x.PrescriptionDate)
                .HasDefaultValueSql("GETDATE()");

            entity.HasIndex(x => x.PrescriptionCode)
                .IsUnique();

            entity.HasOne(x => x.MedicalRecord)
                .WithMany(x => x.Prescriptions)
                .HasForeignKey(x => x.MedicalRecordId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(x => x.Doctor)
                .WithMany(x => x.Prescriptions)
                .HasForeignKey(x => x.DoctorId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(x => x.Patient)
                .WithMany(x => x.Prescriptions)
                .HasForeignKey(x => x.PatientId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(x => x.Encounter)
                .WithMany(x => x.Prescriptions)
                .HasForeignKey(x => x.EncounterId)
                .IsRequired(false)
                .OnDelete(DeleteBehavior.Restrict);
        });


        // =========================================================
        // 15. PRESCRIPTION ITEM
        // =========================================================

        modelBuilder.Entity<PrescriptionItem>(entity =>
        {
            entity.HasKey(x => x.PrescriptionItemId);

            entity.Property(x => x.Dosage)
                .HasMaxLength(100);

            entity.Property(x => x.Frequency)
                .HasMaxLength(100);

            entity.Property(x => x.Duration)
                .HasMaxLength(100);

            entity.Property(x => x.Instruction)
                .HasMaxLength(500);

            entity.HasOne(x => x.Prescription)
                .WithMany(x => x.PrescriptionItems)
                .HasForeignKey(x => x.PrescriptionId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(x => x.Medicine)
                .WithMany(x => x.PrescriptionItems)
                .HasForeignKey(x => x.MedicineId)
                .OnDelete(DeleteBehavior.Restrict);
        });


        // =========================================================
        // 16. LAB RESULT
        // =========================================================

        modelBuilder.Entity<LabResult>(entity =>
        {
            entity.HasKey(x => x.LabResultId);

            entity.Property(x => x.TestName)
                .HasMaxLength(200)
                .IsRequired();

            entity.Property(x => x.Result)
                .HasMaxLength(500);

            entity.Property(x => x.Unit)
                .HasMaxLength(50);

            entity.Property(x => x.ReferenceRange)
                .HasMaxLength(100);

            entity.Property(x => x.FileUrl)
                .HasMaxLength(500);

            entity.HasOne(x => x.MedicalRecord)
                .WithMany(x => x.LabResults)
                .HasForeignKey(x => x.MedicalRecordId)
                .IsRequired(false)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(x => x.Patient)
                .WithMany(x => x.LabResults)
                .HasForeignKey(x => x.PatientId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasIndex(x => x.ServiceOrderItemId)
                .IsUnique()
                .HasFilter("[ServiceOrderItemId] IS NOT NULL");

            entity.HasOne(x => x.ServiceOrderItem)
                .WithOne(x => x.LabResult)
                .HasForeignKey<LabResult>(x => x.ServiceOrderItemId)
                .IsRequired(false)
                .OnDelete(DeleteBehavior.Restrict);
        });


        // =========================================================
        // 17. IMAGING RESULT
        // =========================================================

        modelBuilder.Entity<ImagingResult>(entity =>
        {
            entity.HasKey(x => x.ImagingResultId);

            entity.Property(x => x.ImagingType)
                .HasMaxLength(50)
                .IsRequired();

            entity.Property(x => x.FileUrl)
                .HasMaxLength(500);

            entity.HasOne(x => x.MedicalRecord)
                .WithMany(x => x.ImagingResults)
                .HasForeignKey(x => x.MedicalRecordId)
                .IsRequired(false)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(x => x.Patient)
                .WithMany(x => x.ImagingResults)
                .HasForeignKey(x => x.PatientId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasIndex(x => x.ServiceOrderItemId)
                .IsUnique()
                .HasFilter("[ServiceOrderItemId] IS NOT NULL");

            entity.HasOne(x => x.ServiceOrderItem)
                .WithOne(x => x.ImagingResult)
                .HasForeignKey<ImagingResult>(x => x.ServiceOrderItemId)
                .IsRequired(false)
                .OnDelete(DeleteBehavior.Restrict);
        });


        // =========================================================
        // 18. NEWS
        // =========================================================

        modelBuilder.Entity<News>(entity =>
        {
            entity.HasKey(x => x.NewsId);

            entity.Property(x => x.Title)
                .HasMaxLength(300)
                .IsRequired();

            entity.Property(x => x.Slug)
                .HasMaxLength(350)
                .IsRequired();

            entity.Property(x => x.Summary)
                .HasMaxLength(1000);

            entity.Property(x => x.ThumbnailUrl)
                .HasMaxLength(500);

            entity.Property(x => x.CreatedAt)
                .HasDefaultValueSql("GETDATE()");

            entity.HasIndex(x => x.Slug)
                .IsUnique();

            // entity.HasOne(x => x.Author)
            //     .WithMany(x => x.News)
            //     .HasForeignKey(x => x.AuthorId)
            //     .OnDelete(DeleteBehavior.Restrict);
        });


        // =========================================================
        // 19. HEALTH ARTICLE
        // =========================================================

        modelBuilder.Entity<HealthArticle>(entity =>
        {
            entity.HasKey(x => x.ArticleId);

            entity.Property(x => x.Title)
                .HasMaxLength(300)
                .IsRequired();

            entity.Property(x => x.Slug)
                .HasMaxLength(350)
                .IsRequired();

            entity.Property(x => x.Summary)
                .HasMaxLength(1000);

            entity.Property(x => x.ThumbnailUrl)
                .HasMaxLength(500);

            entity.Property(x => x.Category)
                .HasMaxLength(100);

            entity.Property(x => x.CreatedAt)
                .HasDefaultValueSql("GETDATE()");

            entity.HasIndex(x => x.Slug)
                .IsUnique();

            // entity.HasOne(x => x.Author)
            //     .WithMany(x => x.HealthArticles)
            //     .HasForeignKey(x => x.AuthorId)
            //     .OnDelete(DeleteBehavior.Restrict);
        });


        // =========================================================
        // 20. NOTIFICATION
        // =========================================================

        modelBuilder.Entity<Notification>(entity =>
        {
            entity.HasKey(x => x.NotificationId);

            entity.Property(x => x.Title)
                .HasMaxLength(200)
                .IsRequired();

            entity.Property(x => x.Message)
                .HasMaxLength(1000)
                .IsRequired();

            entity.Property(x => x.Type)
                .HasMaxLength(50);

            entity.Property(x => x.IsRead)
                .HasDefaultValue(false);

            entity.Property(x => x.CreatedAt)
                .HasDefaultValueSql("GETDATE()");

            entity.HasOne(x => x.User)
                .WithMany(x => x.Notifications)
                .HasForeignKey(x => x.UserId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        // =========================================================
        // 21. ENCOUNTER / QR
        // =========================================================

        modelBuilder.Entity<Encounter>(entity =>
        {
            entity.HasKey(x => x.EncounterId);
            entity.Property(x => x.Status).HasMaxLength(30).HasDefaultValue("Open");
            entity.HasIndex(x => x.AppointmentId).IsUnique();
            entity.Property(x => x.PaymentCode).HasMaxLength(20);
            entity.HasIndex(x => x.PaymentCode)
                .IsUnique()
                .HasFilter("[PaymentCode] IS NOT NULL");

            entity.HasOne(x => x.Patient)
                .WithMany()
                .HasForeignKey(x => x.PatientId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(x => x.Appointment)
                .WithOne(x => x.Encounter)
                .HasForeignKey<Encounter>(x => x.AppointmentId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(x => x.Doctor)
                .WithMany()
                .HasForeignKey(x => x.DoctorId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(x => x.Department)
                .WithMany()
                .HasForeignKey(x => x.DepartmentId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<ServiceOrder>(entity =>
        {
            entity.HasKey(x => x.ServiceOrderId);
            entity.Property(x => x.Status).HasMaxLength(30).IsRequired();
            entity.Property(x => x.CreatedAt).HasDefaultValueSql("GETUTCDATE()");
            entity.HasIndex(x => new { x.EncounterId, x.CreatedAt });

            entity.HasOne(x => x.Encounter)
                .WithMany()
                .HasForeignKey(x => x.EncounterId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(x => x.Doctor)
                .WithMany()
                .HasForeignKey(x => x.DoctorId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<ServiceOrderItem>(entity =>
        {
            entity.HasKey(x => x.ServiceOrderItemId);
            entity.Property(x => x.Type).HasMaxLength(20).IsRequired();
            entity.Property(x => x.Name).HasMaxLength(200).IsRequired();
            entity.Property(x => x.Status).HasMaxLength(30).IsRequired();
            entity.HasIndex(x => new { x.Type, x.Status, x.OrderedAt });

            entity.HasOne(x => x.ServiceOrder)
                .WithMany(x => x.Items)
                .HasForeignKey(x => x.ServiceOrderId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<EncounterQrToken>(entity =>
        {
            entity.HasKey(x => x.EncounterQrTokenId);
            entity.Property(x => x.TokenHash).HasMaxLength(64).IsRequired();
            entity.HasIndex(x => x.TokenHash).IsUnique();

            entity.HasOne(x => x.Encounter)
                .WithMany(x => x.QrTokens)
                .HasForeignKey(x => x.EncounterId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(x => x.IssuedByUser)
                .WithMany()
                .HasForeignKey(x => x.IssuedByUserId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<EncounterAccessLog>(entity =>
        {
            entity.HasKey(x => x.EncounterAccessLogId);
            entity.Property(x => x.Action).HasMaxLength(50).IsRequired();

            entity.HasOne(x => x.Encounter)
                .WithMany(x => x.AccessLogs)
                .HasForeignKey(x => x.EncounterId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(x => x.User)
                .WithMany()
                .HasForeignKey(x => x.UserId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(x => x.EncounterQrToken)
                .WithMany()
                .HasForeignKey(x => x.EncounterQrTokenId)
                .IsRequired(false)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<EncounterReferral>(entity =>
        {
           entity.HasKey(x => x.EncounterReferralId);
           entity.Property(x => x.Reason).HasMaxLength(1000).IsRequired();

           entity.HasOne(x => x.Encounter)
               .WithMany(x => x.Referrals)
               .HasForeignKey(x => x.EncounterId)
               .OnDelete(DeleteBehavior.Restrict);

           entity.HasOne(x => x.FromDepartment)
               .WithMany()
               .HasForeignKey(x => x.FromDepartmentId)
               .OnDelete(DeleteBehavior.Restrict);

           entity.HasOne(x => x.ToDepartment)
               .WithMany()
               .HasForeignKey(x => x.ToDepartmentId)
               .OnDelete(DeleteBehavior.Restrict);

           entity.HasOne(x => x.FromDoctor)
               .WithMany()
               .HasForeignKey(x => x.FromDoctorId)
               .OnDelete(DeleteBehavior.Restrict);

           entity.HasOne(x => x.ToDoctor)
               .WithMany()
               .HasForeignKey(x => x.ToDoctorId)
               .OnDelete(DeleteBehavior.Restrict);

           entity.HasOne(x => x.CreatedByUser)
               .WithMany()
               .HasForeignKey(x => x.CreatedByUserId)
               .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<InventoryMedicine>(entity =>
        {
            entity.HasKey(x => x.InventoryMedicineId);
            entity.HasIndex(x => x.MedicineId).IsUnique();
            entity.HasOne(x => x.Medicine)
                .WithOne(x => x.Inventory)
                .HasForeignKey<InventoryMedicine>(x => x.MedicineId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<MedicineBatch>(entity =>
        {
            entity.HasKey(x => x.MedicineBatchId);
            entity.Property(x => x.BatchNumber).HasMaxLength(100).IsRequired();
            entity.Property(x => x.CostPrice).HasColumnType("decimal(18,2)");
            entity.HasIndex(x => new { x.MedicineId, x.BatchNumber }).IsUnique();
            entity.HasOne(x => x.Medicine)
                .WithMany(x => x.Batches)
                .HasForeignKey(x => x.MedicineId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<StockTransaction>(entity =>
        {
            entity.HasKey(x => x.StockTransactionId);
            entity.Property(x => x.TransactionType).HasMaxLength(30).IsRequired();
            entity.Property(x => x.IdempotencyKey).HasMaxLength(100);
            entity.HasIndex(x => x.IdempotencyKey).IsUnique().HasFilter("[IdempotencyKey] IS NOT NULL");
            entity.HasOne(x => x.MedicineBatch)
                .WithMany(x => x.StockTransactions)
                .HasForeignKey(x => x.MedicineBatchId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(x => x.PerformedByUser)
                .WithMany()
                .HasForeignKey(x => x.PerformedByUserId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(x => x.DispensationItem)
                .WithMany(x => x.StockTransactions)
                .HasForeignKey(x => x.DispensationItemId)
                .IsRequired(false)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<Dispensation>(entity =>
        {
            entity.HasKey(x => x.DispensationId);
            entity.Property(x => x.Status).HasMaxLength(30).HasDefaultValue("Draft");
            entity.Property(x => x.IdempotencyKey).HasMaxLength(100);
            entity.HasIndex(x => x.IdempotencyKey).IsUnique().HasFilter("[IdempotencyKey] IS NOT NULL");
            entity.HasOne(x => x.Prescription)
                .WithMany(x => x.Dispensations)
                .HasForeignKey(x => x.PrescriptionId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(x => x.Encounter)
                .WithMany(x => x.Dispensations)
                .HasForeignKey(x => x.EncounterId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(x => x.PharmacistUser)
                .WithMany()
                .HasForeignKey(x => x.PharmacistUserId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<DispensationItem>(entity =>
        {
            entity.HasKey(x => x.DispensationItemId);
            entity.Property(x => x.UnitPrice).HasColumnType("decimal(18,2)");
            entity.HasOne(x => x.Dispensation)
                .WithMany(x => x.Items)
                .HasForeignKey(x => x.DispensationId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(x => x.PrescriptionItem)
                .WithMany()
                .HasForeignKey(x => x.PrescriptionItemId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(x => x.MedicineBatch)
                .WithMany(x => x.DispensationItems)
                .HasForeignKey(x => x.MedicineBatchId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<Invoice>(entity =>
        {
            entity.HasKey(x => x.InvoiceId);
            entity.Property(x => x.InvoiceNumber).HasMaxLength(40).IsRequired();
            entity.Property(x => x.Status).HasMaxLength(30).IsRequired();
            entity.Property(x => x.TotalAmount).HasColumnType("decimal(18,2)");
            entity.HasIndex(x => x.InvoiceNumber).IsUnique();
            entity.HasIndex(x => x.EncounterId).IsUnique();
            entity.HasOne(x => x.Encounter)
                .WithMany()
                .HasForeignKey(x => x.EncounterId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(x => x.Patient)
                .WithMany()
                .HasForeignKey(x => x.PatientId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(x => x.CashierUser)
                .WithMany()
                .HasForeignKey(x => x.CashierUserId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<InvoiceItem>(entity =>
        {
            entity.HasKey(x => x.InvoiceItemId);
            entity.Property(x => x.Description).HasMaxLength(200).IsRequired();
            entity.Property(x => x.UnitPrice).HasColumnType("decimal(18,2)");
            entity.Property(x => x.LineTotal).HasColumnType("decimal(18,2)");
            entity.HasOne(x => x.ServiceOrderItem)
                .WithMany()
                .HasForeignKey(x => x.ServiceOrderItemId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(x => x.DispensationItem)
                .WithMany()
                .HasForeignKey(x => x.DispensationItemId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(x => x.PrescriptionItem)
                .WithMany()
                .HasForeignKey(x => x.PrescriptionItemId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(x => x.Invoice)
                .WithMany(x => x.Items)
                .HasForeignKey(x => x.InvoiceId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Payment>(entity =>
        {
            entity.HasKey(x => x.PaymentId);
            entity.Property(x => x.Status).HasMaxLength(30).IsRequired();
            entity.Property(x => x.Method).HasMaxLength(30).IsRequired();
            entity.Property(x => x.ReferenceNumber).HasMaxLength(100);
            entity.Property(x => x.Amount).HasColumnType("decimal(18,2)");
            entity.HasOne(x => x.Invoice)
                .WithMany(x => x.Payments)
                .HasForeignKey(x => x.InvoiceId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(x => x.ReceiverUser)
                .WithMany()
                .HasForeignKey(x => x.ReceiverUserId)
                .IsRequired(false)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<PaymentTransaction>(entity =>
        {
            entity.HasKey(x => x.TransactionId);
            entity.Property(x => x.TransactionType).HasMaxLength(30).IsRequired();
            entity.Property(x => x.Status).HasMaxLength(30).IsRequired();
            entity.Property(x => x.IdempotencyKey).HasMaxLength(100).IsRequired();
            entity.Property(x => x.ReferenceNumber).HasMaxLength(100);
            entity.Property(x => x.Reason).HasMaxLength(500);
            entity.Property(x => x.FailureMessage).HasMaxLength(500);
            entity.Property(x => x.Amount).HasColumnType("decimal(18,2)");
            entity.HasIndex(x => x.IdempotencyKey).IsUnique();
            entity.HasOne(x => x.Payment)
                .WithMany(x => x.Transactions)
                .HasForeignKey(x => x.PaymentId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(x => x.ProcessorUser)
                .WithMany()
                .HasForeignKey(x => x.ProcessorUserId)
                .OnDelete(DeleteBehavior.Restrict);
        });


        // =========================================================
        // PHÂN QUYỀN, LƯƠNG, CHI PHÍ
        // =========================================================

        modelBuilder.Entity<RolePermission>(entity =>
        {
            entity.HasKey(x => new { x.RoleId, x.Permission });
            entity.Property(x => x.Permission).HasMaxLength(64).IsRequired();
            entity.HasOne(x => x.Role)
                .WithMany(x => x.RolePermissions)
                .HasForeignKey(x => x.RoleId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<EmployeeSalary>(entity =>
        {
            entity.HasKey(x => x.UserId);
            entity.Property(x => x.BaseSalary).HasPrecision(18, 2);
            entity.Property(x => x.Allowance).HasPrecision(18, 2);
            entity.HasOne(x => x.User)
                .WithOne()
                .HasForeignKey<EmployeeSalary>(x => x.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<PayrollPeriod>(entity =>
        {
            entity.HasKey(x => x.PayrollPeriodId);
            entity.HasIndex(x => new { x.Year, x.Month }).IsUnique();
            entity.Property(x => x.StandardWorkDays).HasPrecision(5, 2);
            entity.Property(x => x.Status).HasMaxLength(20).IsRequired();
            entity.Property(x => x.Note).HasMaxLength(500);
        });

        modelBuilder.Entity<PayrollItem>(entity =>
        {
            entity.HasKey(x => x.PayrollItemId);
            entity.HasIndex(x => new { x.PayrollPeriodId, x.UserId }).IsUnique();
            entity.Property(x => x.BaseSalary).HasPrecision(18, 2);
            entity.Property(x => x.Allowance).HasPrecision(18, 2);
            entity.Property(x => x.WorkDays).HasPrecision(5, 2);
            entity.Property(x => x.Bonus).HasPrecision(18, 2);
            entity.Property(x => x.Deduction).HasPrecision(18, 2);
            entity.Property(x => x.GrossPay).HasPrecision(18, 2);
            entity.Property(x => x.NetPay).HasPrecision(18, 2);
            entity.Property(x => x.Note).HasMaxLength(500);
            entity.HasOne(x => x.PayrollPeriod)
                .WithMany(x => x.Items)
                .HasForeignKey(x => x.PayrollPeriodId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(x => x.User)
                .WithMany()
                .HasForeignKey(x => x.UserId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<Expense>(entity =>
        {
            entity.HasKey(x => x.ExpenseId);
            entity.HasIndex(x => x.ExpenseDate);
            entity.Property(x => x.Category).HasMaxLength(50).IsRequired();
            entity.Property(x => x.Amount).HasPrecision(18, 2);
            entity.Property(x => x.Description).HasMaxLength(500).IsRequired();
        });

        // =========================================================
        // SEED ROLES
        // =========================================================

        modelBuilder.Entity<Role>().HasData(
            new Role
            {
                RoleId = 1,
                RoleName = "ADMIN",
                Description = "Quản trị hệ thống",
                IsSystem = true,
                HrManageable = false
            },
            new Role
            {
                RoleId = 2,
                RoleName = "DOCTOR",
                Description = "Bác sĩ",
                IsSystem = true,
                HrManageable = false
            },
            new Role
            {
                RoleId = 3,
                RoleName = "PATIENT",
                Description = "Bệnh nhân",
                IsSystem = true,
                HrManageable = false
            },
            new Role
            {
                RoleId = 4,
                RoleName = "PHARMACIST",
                Description = "Dược sĩ",
                IsSystem = true,
                HrManageable = true
            },
            new Role
            {
                RoleId = 5,
                RoleName = "CASHIER",
                Description = "Thu ngân",
                IsSystem = true,
                HrManageable = true
            },
            new Role
            {
                RoleId = 6,
                RoleName = "RECEPTIONIST",
                Description = "Lễ tân",
                IsSystem = true,
                HrManageable = true
            },
            new Role
            {
                RoleId = 7,
                RoleName = "NURSE",
                Description = "Điều dưỡng",
                IsSystem = true,
                HrManageable = true
            },
            new Role
            {
                RoleId = 8,
                RoleName = "TECHNICIAN",
                Description = "Kỹ thuật viên cận lâm sàng",
                IsSystem = true,
                HrManageable = true
            },
            new Role
            {
                RoleId = 9,
                RoleName = "ACCOUNTANT",
                Description = "Kế toán trưởng",
                IsSystem = true,
                HrManageable = true
            },
            new Role
            {
                RoleId = 10,
                RoleName = "HR_MANAGER",
                Description = "Trưởng phòng nhân sự",
                IsSystem = true,
                HrManageable = false
            }
        );
    }
}