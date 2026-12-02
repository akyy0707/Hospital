using backend.Data;
using backend.Models;
using backend.Services.Billing;
using backend.Services.PatientService;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace backend.Tests;

public class PatientEncounterServiceTests
{
    private static HospitalDbContext SeedData()
    {
        var options = new DbContextOptionsBuilder<HospitalDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;
        var ctx = new HospitalDbContext(options);

        ctx.Users.AddRange(
            new User { UserId = 1, Username = "pa", Email = "a@x", FullName = "Bệnh nhân A" },
            new User { UserId = 2, Username = "pb", Email = "b@x", FullName = "Bệnh nhân B" },
            new User { UserId = 3, Username = "dr", Email = "d@x", FullName = "Bác sĩ X" });
        ctx.Departments.Add(new Department { DepartmentId = 1, DepartmentName = "Nội" });
        ctx.Patients.AddRange(
            new Patient { PatientId = 10, UserId = 1, PatientCode = "P10" },
            new Patient { PatientId = 11, UserId = 2, PatientCode = "P11" });
        ctx.Doctors.Add(new Doctor { DoctorId = 20, UserId = 3, DepartmentId = 1, DoctorCode = "D20" });
        ctx.Appointments.Add(new Appointment
        {
            AppointmentId = 100, PatientId = 10, DoctorId = 20, DepartmentId = 1,
            AppointmentCode = "A100", AppointmentDate = new DateTime(2026, 1, 5), Status = "Completed"
        });
        ctx.Encounters.Add(new Encounter
        {
            EncounterId = 1, PatientId = 10, DoctorId = 20, DepartmentId = 1, AppointmentId = 100,
            Status = "Closed", CheckedInAt = DateTime.UtcNow.AddHours(-2), ClosedAt = DateTime.UtcNow
        });
        ctx.MedicalRecords.Add(new MedicalRecord
        {
            MedicalRecordId = 200, PatientId = 10, DoctorId = 20, AppointmentId = 100, EncounterId = 1,
            Status = "Signed", Conclusion = "Viêm họng"
        });
        ctx.Diagnoses.Add(new Diagnosis
        {
            DiagnosisId = 1, MedicalRecordId = 200, DiagnosisName = "Viêm họng cấp", IsPrimary = true
        });
        ctx.Medicines.Add(new Medicine { MedicineId = 1, MedicineCode = "M1", MedicineName = "Paracetamol", Unit = "viên" });
        ctx.Prescriptions.Add(new Prescription
        {
            PrescriptionId = 300, MedicalRecordId = 200, PatientId = 10, DoctorId = 20, EncounterId = 1,
            PrescriptionCode = "DT-1"
        });
        ctx.PrescriptionItems.Add(new PrescriptionItem
        {
            PrescriptionItemId = 400, PrescriptionId = 300, MedicineId = 1, Quantity = 10
        });
        ctx.Dispensations.Add(new Dispensation
        {
            DispensationId = 500, PrescriptionId = 300, EncounterId = 1, PharmacistUserId = 3, Status = "Completed"
        });
        ctx.DispensationItems.Add(new DispensationItem
        {
            DispensationItemId = 1, DispensationId = 500, PrescriptionItemId = 400, MedicineBatchId = 1,
            QuantityPrescribed = 10, QuantityDispensed = 4
        });
        ctx.ServiceOrders.Add(new ServiceOrder { ServiceOrderId = 1, EncounterId = 1, DoctorId = 20, Status = "Completed" });
        ctx.ServiceOrderItems.Add(new ServiceOrderItem
        {
            ServiceOrderItemId = 1, ServiceOrderId = 1, Type = "Lab", Name = "Công thức máu", Status = "Completed"
        });
        ctx.LabResults.Add(new LabResult
        {
            LabResultId = 1, ServiceOrderItemId = 1, PatientId = 10, TestName = "Công thức máu",
            Result = "5.2", Unit = "G/L", ResultDate = DateTime.UtcNow
        });
        ctx.SaveChanges();
        return ctx;
    }

    private static PatientEncounterService NewService(HospitalDbContext ctx) =>
        new(ctx, new BillingService(ctx, null!));

    [Fact]
    public async Task Patient_sees_full_detail_of_own_encounter()
    {
        using var ctx = SeedData();
        var detail = await NewService(ctx).GetMyEncounterAsync(1, 1);

        Assert.NotNull(detail);
        Assert.Equal("A100", detail!.AppointmentCode);
        Assert.Equal("Bác sĩ X", detail.DoctorName);
        Assert.Equal("Viêm họng", detail.MedicalRecord!.Conclusion);
        Assert.Single(detail.MedicalRecord.Diagnoses);

        var lab = Assert.Single(detail.ServiceItems);
        Assert.Equal("5.2", lab.Result);

        var prescription = Assert.Single(detail.Prescriptions);
        Assert.Equal("PartiallyDispensed", prescription.DispensationStatus);
        Assert.Equal(4, prescription.Items[0].QuantityDispensed);
        Assert.Null(detail.Invoice);
    }

    [Fact]
    public async Task Patient_cannot_open_another_patients_encounter()
    {
        using var ctx = SeedData();
        var service = NewService(ctx);

        Assert.Null(await service.GetMyEncounterAsync(2, 1));
        Assert.Empty(await service.GetMyEncountersAsync(2));

        var list = await service.GetMyEncountersAsync(1);
        var summary = Assert.Single(list);
        Assert.Equal("Viêm họng cấp", summary.PrimaryDiagnosis);
    }
}
