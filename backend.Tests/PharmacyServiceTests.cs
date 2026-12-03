using backend.Data;
using backend.Dtos;
using backend.Models;
using backend.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;

namespace backend.Tests;

public class PharmacyServiceTests
{
    private static HospitalDbContext CreateContext()
    {
        var options = new DbContextOptionsBuilder<HospitalDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .ConfigureWarnings(warnings =>
                warnings.Ignore(InMemoryEventId.TransactionIgnoredWarning))
            .Options;
        var context = new HospitalDbContext(options);

        var department = new Department { DepartmentId = 1, DepartmentName = "Test" };
        var patientUser = new User { UserId = 1, Username = "patient", Email = "patient@test", FullName = "Patient" };
        var doctorUser = new User { UserId = 2, Username = "doctor", Email = "doctor@test", FullName = "Doctor" };
        var pharmacistUser = new User { UserId = 3, Username = "pharmacist", Email = "pharmacist@test", FullName = "Pharmacist" };
        var patient = new Patient { PatientId = 10, UserId = 1, PatientCode = "P10", User = patientUser };
        var doctor = new Doctor { DoctorId = 20, UserId = 2, DepartmentId = 1, DoctorCode = "D20", User = doctorUser, Department = department };
        var schedule = new DoctorSchedule { ScheduleId = 30, DoctorId = 20, Doctor = doctor };
        var slot = new AppointmentSlot
        {
            SlotId = 40,
            ScheduleId = 30,
            Schedule = schedule,
            SlotDate = DateTime.Today.AddDays(1),
            StartTime = new TimeSpan(9, 0, 0),
            EndTime = new TimeSpan(9, 30, 0)
        };
        var appointment = new Appointment
        {
            AppointmentId = 50,
            PatientId = 10,
            Patient = patient,
            DoctorId = 20,
            Doctor = doctor,
            DepartmentId = 1,
            Department = department,
            SlotId = 40,
            Slot = slot,
            AppointmentCode = "A50",
            AppointmentDate = slot.SlotDate.Date
        };
        var encounter = new Encounter
        {
            EncounterId = 60,
            PatientId = 10,
            Patient = patient,
            AppointmentId = 50,
            Appointment = appointment,
            DoctorId = 20,
            Doctor = doctor,
            DepartmentId = 1,
            Department = department,
            Status = "Closed"
        };
        var record = new MedicalRecord
        {
            MedicalRecordId = 70,
            PatientId = 10,
            Patient = patient,
            DoctorId = 20,
            Doctor = doctor,
            AppointmentId = 50,
            Appointment = appointment,
            EncounterId = 60,
            Encounter = encounter
        };
        var medicine = new Medicine
        {
            MedicineId = 80,
            MedicineCode = "M80",
            MedicineName = "Test medicine",
            Unit = "tablet",
            Price = 10
        };
        var prescription = new Prescription
        {
            PrescriptionId = 90,
            MedicalRecordId = 70,
            MedicalRecord = record,
            DoctorId = 20,
            Doctor = doctor,
            PatientId = 10,
            Patient = patient,
            EncounterId = 60,
            Encounter = encounter,
            PrescriptionCode = "RX90"
        };

        // Thanh toán trước khi cấp thuốc: hóa đơn của lượt khám đã trả đủ.
        context.Add(new Invoice
        {
            InvoiceId = 120,
            EncounterId = 60,
            PatientId = 10,
            CashierUserId = 3,
            InvoiceNumber = "INV-TEST-120",
            Status = "Paid",
            TotalAmount = 50
        });
        context.AddRange(
            department, patientUser, doctorUser, pharmacistUser, patient, doctor,
            schedule, slot, appointment, encounter, record, medicine, prescription,
            new PrescriptionItem
            {
                PrescriptionItemId = 100,
                PrescriptionId = 90,
                Prescription = prescription,
                MedicineId = 80,
                Medicine = medicine,
                Quantity = 5
            },
            new MedicineBatch
            {
                MedicineBatchId = 110,
                MedicineId = 80,
                Medicine = medicine,
                BatchNumber = "EARLY",
                ExpiryDate = DateTime.UtcNow.Date.AddDays(20),
                QuantityOnHand = 2
            },
            new MedicineBatch
            {
                MedicineBatchId = 111,
                MedicineId = 80,
                Medicine = medicine,
                BatchNumber = "LATE",
                ExpiryDate = DateTime.UtcNow.Date.AddDays(40),
                QuantityOnHand = 5
            });
        context.SaveChanges();
        return context;
    }

    [Fact]
    public async Task Confirm_rejects_later_batch_while_earlier_batch_has_stock()
    {
        using var context = CreateContext();
        var service = new PharmacyService(context, null!);

        var result = await service.ConfirmAsync(90, 3, new ConfirmDispensationDto
        {
            IdempotencyKey = "fefo-late-batch",
            Items =
            [
                new DispensationItemInputDto
                {
                    PrescriptionItemId = 100,
                    MedicineBatchId = 111,
                    QuantityDispensed = 1
                }
            ]
        });

        Assert.False(result.Success);
        Assert.Contains("FEFO", result.Error);
        Assert.Equal(2, (await context.MedicineBatches.FindAsync(110))!.QuantityOnHand);
        Assert.Equal(5, (await context.MedicineBatches.FindAsync(111))!.QuantityOnHand);
    }

    [Fact]
    public async Task Confirm_returns_cycle_free_response_and_replay_does_not_dispense_twice()
    {
        using var context = CreateContext();
        var service = new PharmacyService(context, null!);
        var request = new ConfirmDispensationDto
        {
            IdempotencyKey = "fefo-early-batch",
            Items =
            [
                new DispensationItemInputDto
                {
                    PrescriptionItemId = 100,
                    MedicineBatchId = 110,
                    QuantityDispensed = 1
                }
            ]
        };

        var result = await service.ConfirmAsync(90, 3, request);
        var replay = await service.ConfirmAsync(90, 3, request);

        Assert.True(result.Success);
        Assert.NotNull(result.Data);
        Assert.Equal("Completed", result.Data!.Status);
        Assert.Equal(90, result.Data.PrescriptionId);
        Assert.Equal(result.Data.DispensationId, replay.Data!.DispensationId);
        Assert.Equal(1, (await context.MedicineBatches.FindAsync(110))!.QuantityOnHand);
    }
}
