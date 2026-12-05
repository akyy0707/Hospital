using backend.Models;
using backend.Services;

namespace backend.Tests;

public class MedicalRecordSearchTests
{
    [Fact]
    public async Task Name_lookup_limits_doctors_to_their_own_clinical_scope()
    {
        using var db = new TestDb();
        var firstPatientUser = db.AddUser(1, "PATIENT", "Nguyen Van An");
        var secondPatientUser = db.AddUser(2, "PATIENT", "Nguyen Van Binh");
        var cancelledPatientUser = db.AddUser(3, "PATIENT", "Nguyen Van Cuong");
        var doctorUser = db.AddUser(4, "DOCTOR", "Tran Thi Binh");
        var otherDoctorUser = db.AddUser(5, "DOCTOR", "Le Van Minh");

        var department = new Department { DepartmentId = 1, DepartmentName = "Test" };
        var firstDoctor = CreateDoctor(20, doctorUser, department);
        var secondDoctor = CreateDoctor(21, otherDoctorUser, department);
        var patients = new[]
        {
            CreatePatient(10, firstPatientUser),
            CreatePatient(11, secondPatientUser),
            CreatePatient(12, cancelledPatientUser)
        };
        var firstSchedule = CreateSchedule(30, firstDoctor);
        var secondSchedule = CreateSchedule(31, secondDoctor);
        var slots = new[]
        {
            CreateSlot(40, firstSchedule),
            CreateSlot(41, secondSchedule),
            CreateSlot(42, firstSchedule)
        };

        db.Context.AddRange(department, firstDoctor, secondDoctor, firstSchedule, secondSchedule);
        db.Context.AddRange(patients);
        db.Context.AddRange(slots);
        db.Context.AddRange(
            CreateAppointment(50, patients[0], firstDoctor, department, slots[0], "Confirmed"),
            CreateAppointment(51, patients[1], secondDoctor, department, slots[1], "Confirmed"),
            CreateAppointment(52, patients[2], firstDoctor, department, slots[2], "Cancelled"));
        await db.Context.SaveChangesAsync();

        var service = new MedicalRecordService(db.Context);
        var doctorActor = new ClinicalActor(4, false, 20, null, false);

        var patientMatches = await service.SearchPatientsAsync(
            "Nguyen", doctorActor, CancellationToken.None);
        var doctorMatches = await service.SearchDoctorsAsync(
            "Tran", doctorActor, CancellationToken.None);

        Assert.Equal([10], patientMatches.Select(match => match.Id));
        Assert.Equal([20], doctorMatches.Select(match => match.Id));
    }

    private static Patient CreatePatient(int id, User user) => new()
    {
        PatientId = id,
        UserId = user.UserId,
        PatientCode = $"P{id}",
        User = user
    };

    private static Doctor CreateDoctor(int id, User user, Department department) => new()
    {
        DoctorId = id,
        UserId = user.UserId,
        DepartmentId = department.DepartmentId,
        DoctorCode = $"D{id}",
        User = user,
        Department = department
    };

    private static DoctorSchedule CreateSchedule(int id, Doctor doctor) => new()
    {
        ScheduleId = id,
        DoctorId = doctor.DoctorId,
        Doctor = doctor,
        DayOfWeek = 1,
        StartTime = TimeSpan.FromHours(9),
        EndTime = TimeSpan.FromHours(12)
    };

    private static AppointmentSlot CreateSlot(int id, DoctorSchedule schedule) => new()
    {
        SlotId = id,
        ScheduleId = schedule.ScheduleId,
        Schedule = schedule,
        SlotDate = DateTime.Today,
        StartTime = TimeSpan.FromHours(9),
        EndTime = TimeSpan.FromHours(9.5),
        Status = "Full"
    };

    private static Appointment CreateAppointment(
        int id,
        Patient patient,
        Doctor doctor,
        Department department,
        AppointmentSlot slot,
        string status) => new()
    {
        AppointmentId = id,
        PatientId = patient.PatientId,
        Patient = patient,
        DoctorId = doctor.DoctorId,
        Doctor = doctor,
        DepartmentId = department.DepartmentId,
        Department = department,
        SlotId = slot.SlotId,
        Slot = slot,
        AppointmentCode = $"A{id}",
        AppointmentDate = DateTime.Today,
        Status = status
    };
}
