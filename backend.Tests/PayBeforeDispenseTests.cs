using backend.Data;
using backend.Dtos;
using backend.DTOs.Billing;
using backend.Models;
using backend.Services;
using backend.Services.Billing;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Xunit;

namespace backend.Tests;

/// <summary>
/// Quy trình: kết thúc khám -> thu ngân lập hóa đơn (dịch vụ + thuốc theo đơn) -> thanh toán -> nhà thuốc cấp thuốc.
/// </summary>
public class PayBeforeDispenseTests
{
    private static HospitalDbContext CreateContext(bool withPrescription)
    {
        var options = new DbContextOptionsBuilder<HospitalDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .ConfigureWarnings(w => w.Ignore(InMemoryEventId.TransactionIgnoredWarning))
            .Options;
        var ctx = new HospitalDbContext(options);

        ctx.Users.AddRange(
            new User { UserId = 1, Username = "p", Email = "p@x", FullName = "Bệnh nhân" },
            new User { UserId = 2, Username = "d", Email = "d@x", FullName = "Bác sĩ" },
            new User { UserId = 5, Username = "c", Email = "c@x", FullName = "Thu ngân" });
        ctx.Departments.Add(new Department { DepartmentId = 1, DepartmentName = "Nội" });
        ctx.Patients.Add(new Patient { PatientId = 10, UserId = 1, PatientCode = "P10" });
        ctx.Doctors.Add(new Doctor { DoctorId = 20, UserId = 2, DepartmentId = 1, DoctorCode = "D20" });
        ctx.Services.Add(new Service { ServiceId = 3, DepartmentId = 1, ServiceName = "Khám nội", Price = 150000 });
        ctx.Appointments.Add(new Appointment
        {
            AppointmentId = 100, PatientId = 10, DoctorId = 20, DepartmentId = 1, ServiceId = 3,
            AppointmentCode = "A100", Status = "Completed"
        });
        ctx.Encounters.Add(new Encounter
        {
            EncounterId = 1, PatientId = 10, DoctorId = 20, DepartmentId = 1, AppointmentId = 100,
            Status = "Closed", CheckedInAt = DateTime.UtcNow
        });
        ctx.MedicalRecords.Add(new MedicalRecord
        {
            MedicalRecordId = 200, PatientId = 10, DoctorId = 20, AppointmentId = 100, EncounterId = 1, Status = "Signed"
        });

        if (withPrescription)
        {
            ctx.Medicines.AddRange(
                new Medicine { MedicineId = 1, MedicineCode = "M1", MedicineName = "Paracetamol", Unit = "viên", Price = 2000 },
                new Medicine { MedicineId = 2, MedicineCode = "M2", MedicineName = "Vitamin C", Unit = "viên", Price = null });
            ctx.Prescriptions.Add(new Prescription
            {
                PrescriptionId = 300, MedicalRecordId = 200, DoctorId = 20, PatientId = 10, EncounterId = 1,
                PrescriptionCode = "DT-1"
            });
            ctx.PrescriptionItems.AddRange(
                new PrescriptionItem { PrescriptionItemId = 400, PrescriptionId = 300, MedicineId = 1, Quantity = 10 },
                new PrescriptionItem { PrescriptionItemId = 401, PrescriptionId = 300, MedicineId = 2, Quantity = 5 });
            ctx.MedicineBatches.Add(new MedicineBatch
            {
                MedicineBatchId = 500, MedicineId = 1, BatchNumber = "L1",
                ExpiryDate = DateTime.UtcNow.Date.AddDays(100), QuantityOnHand = 100
            });
        }

        ctx.SaveChanges();
        return ctx;
    }

    private static BillingService Billing(HospitalDbContext ctx) => new(ctx, null!);

    [Fact]
    public async Task Invoice_is_created_before_dispensing_and_bills_prescribed_medicine()
    {
        using var ctx = CreateContext(withPrescription: true);

        var invoice = await Billing(ctx).CreateInvoiceAsync(5, new CreateInvoiceRequest { EncounterId = 1 });

        Assert.Equal(3, invoice.Items.Count);
        Assert.Equal(150000 + 10 * 2000, invoice.TotalAmount);
        var stored = ctx.InvoiceItems.Where(x => x.InvoiceId == invoice.InvoiceId).ToList();
        Assert.Equal(2, stored.Count(x => x.PrescriptionItemId != null));
        Assert.Contains(stored, x => x.PrescriptionItemId == 401 && x.UnitPrice == 0);
    }

    [Fact]
    public async Task Visit_without_prescription_is_billed_for_service_only()
    {
        using var ctx = CreateContext(withPrescription: false);

        var billable = await Billing(ctx).GetBillableEncountersAsync();
        Assert.Single(billable);

        var invoice = await Billing(ctx).CreateInvoiceAsync(5, new CreateInvoiceRequest { EncounterId = 1 });
        var line = Assert.Single(invoice.Items);
        Assert.Equal("Khám nội", line.Description);
        Assert.Equal(150000, invoice.TotalAmount);
    }

    [Fact]
    public async Task Pharmacy_cannot_dispense_until_invoice_is_paid()
    {
        using var ctx = CreateContext(withPrescription: true);
        var pharmacy = new PharmacyService(ctx, null!);
        var request = new ConfirmDispensationDto
        {
            Items = { new DispensationItemInputDto { PrescriptionItemId = 400, MedicineBatchId = 500, QuantityDispensed = 10 } }
        };

        var queue = await pharmacy.GetQueueAsync();
        Assert.Equal("NoInvoice", Assert.Single(queue).PaymentStatus);
        var beforeInvoice = await pharmacy.ConfirmAsync(300, 5, request);
        Assert.False(beforeInvoice.Success);
        Assert.Contains("thanh toán", beforeInvoice.Error);

        var invoice = await Billing(ctx).CreateInvoiceAsync(5, new CreateInvoiceRequest { EncounterId = 1 });
        Assert.Equal("Unpaid", Assert.Single(await pharmacy.GetQueueAsync()).PaymentStatus);
        Assert.False((await pharmacy.ConfirmAsync(300, 5, request)).Success);

        await Billing(ctx).AddPaymentAsync(invoice.InvoiceId, 5, new CreatePaymentRequest
        {
            Amount = invoice.TotalAmount, Method = "CASH", IdempotencyKey = "pay-1"
        });
        Assert.True(Assert.Single(await pharmacy.GetQueueAsync()).IsPaid);

        var dispensed = await pharmacy.ConfirmAsync(300, 5, request);
        Assert.True(dispensed.Success, dispensed.Error);
        Assert.Equal(90, ctx.MedicineBatches.Single().QuantityOnHand);
        // Cấp thuốc không làm thay đổi hóa đơn đã thu.
        Assert.Equal(150000 + 10 * 2000, ctx.Invoices.Single().TotalAmount);
    }

    [Fact]
    public async Task Prescription_cannot_change_after_encounter_is_closed()
    {
        using var ctx = CreateContext(withPrescription: true);
        var service = new PrescriptionService(ctx);

        var create = await service.CreateAsync(new CreatePrescriptionDto
        {
            MedicalRecordId = 200,
            Items = { new PrescriptionItemInputDto { MedicineId = 1, Quantity = 1 } }
        });
        Assert.False(create.Success);

        var update = await service.UpdateItemAsync(300, 400, new UpdatePrescriptionItemDto { Quantity = 20 });
        Assert.False(update.Success);
        Assert.Equal(10, ctx.PrescriptionItems.Find(400)!.Quantity);
    }
}
