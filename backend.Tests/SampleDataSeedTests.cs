using System.Reflection;
using backend.Data;
using backend.Models;
using Microsoft.EntityFrameworkCore;

namespace backend.Tests;

public class SampleDataSeedTests
{
    private const string BatchPrefix = "SEED-BATCH-";

    [Fact]
    public async Task Sample_batch_content_is_omitted_when_batch_flag_is_off()
    {
        using var testDb = new TestDb();
        var context = testDb.Context;
        var admin = new User
        {
            Username = "seed-admin",
            Email = "seed-admin@test.vn",
            PasswordHash = "not-used",
            FullName = "Quản trị viên",
            IsActive = true,
            CreatedAt = DateTime.UtcNow
        };
        context.Users.Add(admin);
        await context.SaveChangesAsync();
        context.UserRoles.Add(new UserRole
        {
            UserId = admin.UserId,
            RoleId = testDb.RoleId("ADMIN")
        });
        await context.SaveChangesAsync();

        await RunPrivateSeederAsync("SeedContentAsync", context, false);

        Assert.Empty(await context.News.Where(x => x.Slug.StartsWith("du-lieu-mau-tin-tuc-")).ToListAsync());
        Assert.Empty(await context.HealthArticles.Where(x => x.Slug.StartsWith("du-lieu-mau-bai-viet-")).ToListAsync());
    }

    [Fact]
    public async Task Sample_business_batch_adds_thirty_rows_once_and_avoids_clinical_or_financial_events()
    {
        using var testDb = new TestDb();
        var context = testDb.Context;
        context.Departments.Add(new Department
        {
            DepartmentId = 1,
            DepartmentName = "Khoa mẫu 1",
            IsActive = true
        });
        context.Departments.Add(new Department
        {
            DepartmentId = 2,
            DepartmentName = "Khoa mẫu 2",
            IsActive = true
        });
        context.Services.Add(new Service
        {
            ServiceId = 1,
            DepartmentId = 1,
            ServiceName = "Dịch vụ mẫu 1",
            Price = 100000m,
            IsActive = true
        });
        context.Services.Add(new Service
        {
            ServiceId = 2,
            DepartmentId = 2,
            ServiceName = "Dịch vụ mẫu 2",
            Price = 100000m,
            IsActive = true
        });
        var admin = new User
        {
            Username = "seed-admin",
            Email = "seed-admin@test.vn",
            PasswordHash = "not-used",
            FullName = "Quản trị viên",
            IsActive = true,
            CreatedAt = DateTime.UtcNow
        };
        context.Users.Add(admin);
        await context.SaveChangesAsync();
        context.UserRoles.Add(new UserRole
        {
            UserId = admin.UserId,
            RoleId = testDb.RoleId("ADMIN")
        });
        await context.SaveChangesAsync();

        var options = new SeedOptions
        {
            Enabled = true,
            SampleData = true,
            DefaultPassword = "sample-password"
        };

        await RunPrivateSeederAsync("SeedSampleBusinessBatchAsync", context, options);
        await RunPrivateSeederAsync("SeedContentAsync", context, true);

        Assert.Equal(60, await context.Users.CountAsync(x => x.Username.StartsWith(BatchPrefix)));
        Assert.Equal(60, await context.UserRoles.CountAsync(x => x.User.Username.StartsWith(BatchPrefix)));
        Assert.Equal(30, await context.Patients.CountAsync(x => x.User.Username.StartsWith(BatchPrefix)));
        Assert.Equal(30, await context.Doctors.CountAsync(x => x.User.Username.StartsWith(BatchPrefix)));
        Assert.Equal(30, await context.DoctorSchedules.CountAsync(x => x.Session == "SampleBatch"));
        Assert.Equal(30, await context.AppointmentSlots.CountAsync(x => x.Schedule.Session == "SampleBatch"));
        Assert.All(
            await context.AppointmentSlots.Where(x => x.Schedule.Session == "SampleBatch").ToListAsync(),
            slot =>
            {
                Assert.Equal("Full", slot.Status);
                Assert.Equal(1, slot.BookedCount);
            });
        Assert.Equal(30, await context.Appointments.CountAsync(x => x.AppointmentCode.StartsWith(BatchPrefix)));
        Assert.Equal(30, await context.Notifications.CountAsync(x => x.Type == "SampleData"));
        Assert.Equal(30, await context.Medicines.CountAsync(x => x.MedicineCode.StartsWith(BatchPrefix)));
        Assert.Equal(30, await context.InventoryMedicines.CountAsync(x => x.Medicine.MedicineCode.StartsWith(BatchPrefix)));
        Assert.Equal(30, await context.MedicineBatches.CountAsync(x => x.BatchNumber.StartsWith(BatchPrefix)));
        Assert.Equal(30, await context.News.CountAsync(x => x.Slug.StartsWith("du-lieu-mau-tin-tuc-")));
        Assert.Equal(30, await context.HealthArticles.CountAsync(x => x.Slug.StartsWith("du-lieu-mau-bai-viet-")));
        Assert.Equal(30, await context.Encounters.CountAsync());
        Assert.Equal(30, await context.MedicalRecords.CountAsync());
        Assert.Equal(30, await context.Diagnoses.CountAsync());
        Assert.Equal(30, await context.Prescriptions.CountAsync());
        Assert.Equal(30, await context.PrescriptionItems.CountAsync());
        Assert.Equal(30, await context.ServiceOrders.CountAsync());
        Assert.Equal(30, await context.ServiceOrderItems.CountAsync());
        Assert.Equal(15, await context.ServiceOrderItems.CountAsync(x => x.Type == "Lab"));
        Assert.Equal(15, await context.ServiceOrderItems.CountAsync(x => x.Type == "Imaging"));
        Assert.Equal(30, await context.LabResults.CountAsync());
        Assert.Equal(30, await context.ImagingResults.CountAsync());
        Assert.Equal(15, await context.LabResults.CountAsync(x => x.ServiceOrderItemId != null));
        Assert.Equal(15, await context.ImagingResults.CountAsync(x => x.ServiceOrderItemId != null));
        Assert.Equal(15, await context.LabResults.CountAsync(x => x.ServiceOrderItemId == null));
        Assert.Equal(15, await context.ImagingResults.CountAsync(x => x.ServiceOrderItemId == null));
        Assert.Equal(30, await context.EncounterReferrals.CountAsync());
        Assert.All(await context.Appointments.ToListAsync(), appointment => Assert.Equal("CheckedIn", appointment.Status));
        var seededAppointments = await context.Appointments
            .Where(x => x.AppointmentCode.StartsWith(BatchPrefix))
            .Include(x => x.Encounter)
            .Include(x => x.Slot)
            .ToListAsync();
        Assert.All(seededAppointments, appointment =>
        {
            Assert.NotNull(appointment.Encounter);
            Assert.Equal(appointment.AppointmentId, appointment.Encounter.AppointmentId);
            Assert.Equal(appointment.AppointmentDate.Date, appointment.Slot.SlotDate.Date);
        });
        Assert.All(await context.Encounters.ToListAsync(), encounter =>
        {
            Assert.Equal("Open", encounter.Status);
            Assert.NotNull(encounter.CheckedInAt);
            Assert.Null(encounter.ClosedAt);
        });
        Assert.All(await context.MedicalRecords.ToListAsync(), record =>
        {
            Assert.Equal("Draft", record.Status);
            Assert.Null(record.SignedAt);
            Assert.Contains("giả lập", record.Note);
        });
        Assert.All(await context.ServiceOrders.ToListAsync(), order => Assert.Equal("Completed", order.Status));
        Assert.All(await context.ServiceOrderItems.ToListAsync(), item =>
        {
            Assert.Equal("Completed", item.Status);
            Assert.NotNull(item.StartedAt);
            Assert.NotNull(item.CompletedAt);
        });
        Assert.All(await context.LabResults.ToListAsync(), result =>
        {
            Assert.NotNull(result.MedicalRecordId);
            Assert.NotEqual(0, result.PatientId);
            Assert.Contains("giả lập", result.Conclusion);
        });
        Assert.All(await context.ImagingResults.ToListAsync(), result =>
        {
            Assert.NotNull(result.MedicalRecordId);
            Assert.NotEqual(0, result.PatientId);
            Assert.Contains("giả lập", result.Conclusion);
        });
        var linkedLabResults = await context.LabResults
            .Where(x => x.ServiceOrderItemId != null)
            .Include(x => x.ServiceOrderItem)
            .ToListAsync();
        Assert.All(linkedLabResults, result => Assert.Equal("Lab", result.ServiceOrderItem!.Type));
        var linkedImagingResults = await context.ImagingResults
            .Where(x => x.ServiceOrderItemId != null)
            .Include(x => x.ServiceOrderItem)
            .ToListAsync();
        Assert.All(linkedImagingResults, result => Assert.Equal("Imaging", result.ServiceOrderItem!.Type));
        var referrals = await context.EncounterReferrals.Include(x => x.Encounter).ToListAsync();
        Assert.All(referrals, referral =>
        {
            Assert.NotEqual(referral.FromDepartmentId, referral.ToDepartmentId);
            Assert.Contains("dữ liệu mẫu", referral.Reason);
            Assert.Equal(referral.ToDepartmentId, referral.Encounter.DepartmentId);
            Assert.Equal(referral.ToDoctorId, referral.Encounter.DoctorId);
        });
        Assert.Empty(await context.Dispensations.ToListAsync());
        Assert.Empty(await context.Invoices.ToListAsync());
        Assert.Empty(await context.Payments.ToListAsync());
        Assert.Empty(await context.PaymentTransactions.ToListAsync());
        Assert.Empty(await context.StockTransactions.ToListAsync());
        Assert.Empty(await context.EncounterQrTokens.ToListAsync());
        Assert.Empty(await context.EncounterAccessLogs.ToListAsync());
        Assert.All(
            await context.MedicineBatches.Where(x => x.BatchNumber.StartsWith(BatchPrefix)).ToListAsync(),
            batch => Assert.Equal(0, batch.QuantityOnHand));
        Assert.All(
            await context.News.Where(x => x.Slug.StartsWith("du-lieu-mau-tin-tuc-")).ToListAsync(),
            article => Assert.False(article.IsPublished));
        Assert.All(
            await context.HealthArticles.Where(x => x.Slug.StartsWith("du-lieu-mau-bai-viet-")).ToListAsync(),
            article => Assert.False(article.IsPublished));

        await RunPrivateSeederAsync("SeedSampleBusinessBatchAsync", context, options);
        await RunPrivateSeederAsync("SeedContentAsync", context, true);

        Assert.Equal(60, await context.Users.CountAsync(x => x.Username.StartsWith(BatchPrefix)));
        Assert.Equal(60, await context.UserRoles.CountAsync(x => x.User.Username.StartsWith(BatchPrefix)));
        Assert.Equal(30, await context.Patients.CountAsync(x => x.User.Username.StartsWith(BatchPrefix)));
        Assert.Equal(30, await context.Doctors.CountAsync(x => x.User.Username.StartsWith(BatchPrefix)));
        Assert.Equal(30, await context.DoctorSchedules.CountAsync(x => x.Session == "SampleBatch"));
        Assert.Equal(30, await context.AppointmentSlots.CountAsync(x => x.Schedule.Session == "SampleBatch"));
        Assert.Equal(30, await context.Appointments.CountAsync(x => x.AppointmentCode.StartsWith(BatchPrefix)));
        Assert.Equal(30, await context.Notifications.CountAsync(x => x.Type == "SampleData"));
        Assert.Equal(30, await context.Medicines.CountAsync(x => x.MedicineCode.StartsWith(BatchPrefix)));
        Assert.Equal(30, await context.InventoryMedicines.CountAsync(x => x.Medicine.MedicineCode.StartsWith(BatchPrefix)));
        Assert.Equal(30, await context.MedicineBatches.CountAsync(x => x.BatchNumber.StartsWith(BatchPrefix)));
        Assert.Equal(30, await context.News.CountAsync(x => x.Slug.StartsWith("du-lieu-mau-tin-tuc-")));
        Assert.Equal(30, await context.HealthArticles.CountAsync(x => x.Slug.StartsWith("du-lieu-mau-bai-viet-")));
        Assert.Equal(30, await context.Encounters.CountAsync());
        Assert.Equal(30, await context.MedicalRecords.CountAsync());
        Assert.Equal(30, await context.Diagnoses.CountAsync());
        Assert.Equal(30, await context.Prescriptions.CountAsync());
        Assert.Equal(30, await context.PrescriptionItems.CountAsync());
        Assert.Equal(30, await context.ServiceOrders.CountAsync());
        Assert.Equal(30, await context.ServiceOrderItems.CountAsync());
        Assert.Equal(30, await context.LabResults.CountAsync());
        Assert.Equal(30, await context.ImagingResults.CountAsync());
        Assert.Equal(30, await context.EncounterReferrals.CountAsync());
    }

    private static async Task RunPrivateSeederAsync(string methodName, params object[] arguments)
    {
        var method = typeof(DbSeeder).GetMethod(
            methodName,
            BindingFlags.NonPublic | BindingFlags.Static)
            ?? throw new InvalidOperationException($"Seeder method not found: {methodName}");
        var task = method.Invoke(null, arguments) as Task
            ?? throw new InvalidOperationException($"Seeder method did not return a task: {methodName}");
        await task;
    }
}
