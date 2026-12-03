using backend.Data;
using backend.DTOs.Appointment;
using backend.Models;
using backend.Services.AppointmentService;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;

namespace backend.Tests;

public class AppointmentServiceTests
{
    private static readonly DateTime AppointmentDay = DateTime.Today.AddDays(10);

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
        var doctorOneUser = new User { UserId = 2, Username = "doctor-one", Email = "doctor-one@test", FullName = "Doctor One" };
        var doctorTwoUser = new User { UserId = 3, Username = "doctor-two", Email = "doctor-two@test", FullName = "Doctor Two" };
        var patient = new Patient { PatientId = 10, UserId = 1, PatientCode = "P10", User = patientUser };
        var doctorOne = new Doctor
        {
            DoctorId = 20,
            UserId = 2,
            DepartmentId = 1,
            DoctorCode = "D20",
            User = doctorOneUser,
            Department = department
        };
        var doctorTwo = new Doctor
        {
            DoctorId = 21,
            UserId = 3,
            DepartmentId = 1,
            DoctorCode = "D21",
            User = doctorTwoUser,
            Department = department
        };
        var firstSchedule = new DoctorSchedule { ScheduleId = 30, DoctorId = 20, Doctor = doctorOne };
        var overlappingSchedule = new DoctorSchedule { ScheduleId = 31, DoctorId = 20, Doctor = doctorOne };
        var availableSchedule = new DoctorSchedule { ScheduleId = 32, DoctorId = 21, Doctor = doctorTwo };
        var bookedSlot = CreateSlot(40, firstSchedule);
        var overlappingSlot = CreateSlot(41, overlappingSchedule);
        var availableSlot = CreateSlot(42, availableSchedule);

        context.AddRange(
            department, patientUser, doctorOneUser, doctorTwoUser, patient,
            doctorOne, doctorTwo, firstSchedule, overlappingSchedule,
            availableSchedule, bookedSlot, overlappingSlot, availableSlot,
            new Appointment
            {
                AppointmentId = 50,
                PatientId = 10,
                Patient = patient,
                DoctorId = 20,
                Doctor = doctorOne,
                DepartmentId = 1,
                Department = department,
                SlotId = 40,
                Slot = bookedSlot,
                AppointmentCode = "A50",
                AppointmentDate = AppointmentDay.Date.Add(bookedSlot.StartTime),
                Status = "Confirmed"
            });
        context.SaveChanges();
        return context;
    }

    private static AppointmentSlot CreateSlot(int slotId, DoctorSchedule schedule) =>
        new()
        {
            SlotId = slotId,
            ScheduleId = schedule.ScheduleId,
            Schedule = schedule,
            SlotDate = AppointmentDay.Date,
            StartTime = new TimeSpan(9, 0, 0),
            EndTime = new TimeSpan(9, 30, 0),
            Status = "Available",
            MaxPatients = 1
        };

    private static AppointmentService CreateService(HospitalDbContext context) =>
        new(context, new NoOpSlotGenerationService(), null!);

    [Fact]
    public async Task Auto_booking_skips_doctor_with_overlapping_appointment_on_another_slot()
    {
        using var context = CreateContext();
        var service = CreateService(context);

        var appointment = await service.CreateAutoAppointmentAsync(1, new CreateAutoAppointmentDto
        {
            DepartmentId = 1,
            SlotDate = AppointmentDay.Date,
            StartTime = new TimeSpan(9, 0, 0),
            Reason = "Test overlap"
        });

        Assert.NotNull(appointment);
        Assert.Equal(21, appointment!.DoctorId);
        Assert.Equal(2, context.Appointments.Count());
    }

    [Fact]
    public async Task Direct_booking_rejects_overlapping_slot_for_same_doctor()
    {
        using var context = CreateContext();
        var service = CreateService(context);

        var exception = await Assert.ThrowsAsync<InvalidOperationException>(() =>
            service.CreateAppointmentAsync(1, new CreateAppointmentDto
            {
                DoctorId = 20,
                DepartmentId = 1,
                SlotId = 41,
                Reason = "Test overlap"
            }));

        Assert.Contains("đã có lịch hẹn", exception.Message);
        Assert.Equal(1, context.Appointments.Count());
        Assert.Equal(0, (await context.AppointmentSlots.FindAsync(41))!.BookedCount);
    }

    [Fact]
    public async Task Direct_booking_allows_second_patient_in_same_multi_patient_slot()
    {
        using var context = CreateContext();
        var slot = (await context.AppointmentSlots.FindAsync(40))!;
        slot.MaxPatients = 2;
        slot.BookedCount = 1;
        var secondUser = new User { UserId = 4, Username = "patient-two", Email = "p2@test", FullName = "Patient Two" };
        context.AddRange(secondUser, new Patient { PatientId = 11, UserId = 4, PatientCode = "P11", User = secondUser });
        await context.SaveChangesAsync();

        var appointment = await CreateService(context).CreateAppointmentAsync(4, new CreateAppointmentDto
        {
            DoctorId = 20,
            DepartmentId = 1,
            SlotId = 40,
            Reason = "Second patient"
        });

        Assert.NotNull(appointment);
        Assert.Equal(2, context.Appointments.Count(x => x.SlotId == 40));
        Assert.Equal("Full", (await context.AppointmentSlots.FindAsync(40))!.Status);
    }

    private sealed class NoOpSlotGenerationService : IAppointmentSlotGenerationService
    {
        public Task EnsureRollingWindowAsync(int? doctorId = null) => Task.CompletedTask;
    }
}
