using System.Security.Claims;
using backend.Data;
using backend.Dtos;
using backend.Models;
using backend.Services;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace backend.Tests;

public class ClinicalAccessTests
{
    private static HospitalDbContext NewContext()
    {
        var options = new DbContextOptionsBuilder<HospitalDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;
        return new HospitalDbContext(options);
    }

    private static ClaimsPrincipal Principal(int userId, params string[] roles)
    {
        var claims = new List<Claim> { new(ClaimTypes.NameIdentifier, userId.ToString()) };
        claims.AddRange(roles.Select(r => new Claim(ClaimTypes.Role, r)));
        // Như lúc xác thực token: quyền mặc định của role được gắn thành claim "permission".
        claims.AddRange(roles.SelectMany(backend.Authorization.Permissions.DefaultsFor).Distinct()
            .Select(p => new Claim(backend.Authorization.Permissions.ClaimType, p)));
        return new ClaimsPrincipal(new ClaimsIdentity(claims, "test"));
    }

    // userId 1 = bệnh nhân A (PatientId 10), 2 = bệnh nhân B (11), 3 = bác sĩ X (DoctorId 20), 4 = bác sĩ Y (21)
    private static HospitalDbContext SeedData()
    {
        var ctx = NewContext();
        ctx.Patients.AddRange(
            new Patient { PatientId = 10, UserId = 1, PatientCode = "P10" },
            new Patient { PatientId = 11, UserId = 2, PatientCode = "P11" });
        ctx.Doctors.AddRange(
            new Doctor { DoctorId = 20, UserId = 3, DoctorCode = "D20" },
            new Doctor { DoctorId = 21, UserId = 4, DoctorCode = "D21" });
        ctx.Appointments.Add(new Appointment
        {
            AppointmentId = 100, PatientId = 10, DoctorId = 20, Status = "Confirmed",
            AppointmentCode = "A100"
        });
        ctx.MedicalRecords.Add(new MedicalRecord
        {
            MedicalRecordId = 200, PatientId = 10, DoctorId = 20, AppointmentId = 100
        });
        ctx.Prescriptions.Add(new Prescription
        {
            PrescriptionId = 300, MedicalRecordId = 200, PatientId = 10, DoctorId = 20,
            PrescriptionCode = "DT-1"
        });
        ctx.SaveChanges();
        return ctx;
    }

    [Fact]
    public async Task Patient_can_read_own_data_but_not_other_patients()
    {
        using var ctx = SeedData();
        var access = new ClinicalAccessService(ctx);

        var patientA = (await access.GetActorAsync(Principal(1, "PATIENT")))!;
        Assert.True(await access.CanReadPatientAsync(patientA, 10));
        Assert.False(await access.CanReadPatientAsync(patientA, 11));
        Assert.True(await access.CanReadRecordAsync(patientA, 200));

        var patientB = (await access.GetActorAsync(Principal(2, "PATIENT")))!;
        Assert.False(await access.CanReadRecordAsync(patientB, 200));
        Assert.False(await access.CanReadPrescriptionAsync(patientB, 300));
    }

    [Fact]
    public async Task Doctor_can_only_access_patients_and_records_they_treat()
    {
        using var ctx = SeedData();
        var access = new ClinicalAccessService(ctx);

        var owner = (await access.GetActorAsync(Principal(3, "DOCTOR")))!;
        Assert.True(await access.CanReadPatientAsync(owner, 10));
        Assert.False(await access.CanReadPatientAsync(owner, 11));
        Assert.True(await access.CanWriteRecordAsync(owner, 200));
        Assert.True(await access.CanWritePrescriptionAsync(owner, 300));
        Assert.True(await access.CanWriteAppointmentRecordAsync(owner, 100));

        var other = (await access.GetActorAsync(Principal(4, "DOCTOR")))!;
        Assert.False(await access.CanReadPatientAsync(other, 10));
        Assert.False(await access.CanWriteRecordAsync(other, 200));
        Assert.False(await access.CanWritePrescriptionAsync(other, 300));
        Assert.False(await access.CanReadRecordAsync(other, 200));
    }

    [Fact]
    public async Task Patient_cannot_write_clinical_data()
    {
        using var ctx = SeedData();
        var access = new ClinicalAccessService(ctx);
        var patient = (await access.GetActorAsync(Principal(1, "PATIENT")))!;

        Assert.False(await access.CanWriteRecordAsync(patient, 200));
        Assert.False(await access.CanWritePrescriptionAsync(patient, 300));
    }

    [Fact]
    public async Task Admin_and_pharmacist_have_expected_read_access()
    {
        using var ctx = SeedData();
        var access = new ClinicalAccessService(ctx);

        var admin = (await access.GetActorAsync(Principal(9, "ADMIN")))!;
        Assert.True(await access.CanReadPatientAsync(admin, 11));
        Assert.True(await access.CanReadRecordAsync(admin, 200));

        var pharmacist = (await access.GetActorAsync(Principal(8, "PHARMACIST")))!;
        Assert.True(await access.CanReadPrescriptionAsync(pharmacist, 300));
        Assert.False(await access.CanReadRecordAsync(pharmacist, 200));
    }

    [Fact]
    public async Task Prescription_items_are_locked_after_dispensation()
    {
        using var ctx = SeedData();
        ctx.Medicines.Add(new Medicine { MedicineId = 1, MedicineCode = "M1", MedicineName = "Para", Unit = "viên" });
        ctx.PrescriptionItems.Add(new PrescriptionItem { PrescriptionItemId = 400, PrescriptionId = 300, MedicineId = 1, Quantity = 2 });
        ctx.Dispensations.Add(new Dispensation { DispensationId = 500, PrescriptionId = 300, EncounterId = 1, PharmacistUserId = 8, Status = "Completed" });
        ctx.SaveChanges();

        var service = new PrescriptionService(ctx);

        var update = await service.UpdateItemAsync(300, 400, new UpdatePrescriptionItemDto { Quantity = 5 });
        Assert.False(update.Success);

        var remove = await service.RemoveItemAsync(300, 400);
        Assert.False(remove.Success);

        var add = await service.AddItemAsync(300, new AddPrescriptionItemDto { MedicineId = 1, Quantity = 1 });
        Assert.False(add.Success);
    }
}