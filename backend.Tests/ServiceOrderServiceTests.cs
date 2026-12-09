using backend.Models;
using backend.Services;
using backend.Services.ImagingResultService;
using backend.Services.LabResultService;

namespace backend.Tests;

public class ServiceOrderServiceTests
{
    [Fact]
    public async Task Get_by_encounter_includes_lab_and_imaging_result_details_for_the_doctor()
    {
        using var db = new TestDb();
        db.Context.Users.AddRange(
            new User { UserId = 1, Username = "patient", Email = "patient@test.vn", FullName = "Bệnh nhân" },
            new User { UserId = 2, Username = "doctor", Email = "doctor@test.vn", FullName = "Bác sĩ" });
        db.Context.Departments.Add(new Department { DepartmentId = 1, DepartmentName = "Chẩn đoán hình ảnh" });
        db.Context.Patients.Add(new Patient { PatientId = 10, UserId = 1, PatientCode = "P10" });
        db.Context.Doctors.Add(new Doctor { DoctorId = 20, UserId = 2, DepartmentId = 1, DoctorCode = "D20" });
        db.Context.Appointments.Add(new Appointment
        {
            AppointmentId = 100,
            PatientId = 10,
            DoctorId = 20,
            DepartmentId = 1,
            AppointmentCode = "A100",
            AppointmentDate = new DateTime(2026, 12, 9),
            Status = "CheckedIn"
        });
        db.Context.Encounters.Add(new Encounter
        {
            EncounterId = 1,
            PatientId = 10,
            DoctorId = 20,
            DepartmentId = 1,
            AppointmentId = 100
        });
        db.Context.ServiceOrders.Add(new ServiceOrder
        {
            ServiceOrderId = 1,
            EncounterId = 1,
            DoctorId = 20,
            Status = "Completed"
        });
        db.Context.ServiceOrderItems.Add(new ServiceOrderItem
        {
            ServiceOrderItemId = 1,
            ServiceOrderId = 1,
            Type = "Imaging",
            Name = "X-quang ngực",
            Status = "Completed"
        });
        db.Context.ServiceOrderItems.Add(new ServiceOrderItem
        {
            ServiceOrderItemId = 2,
            ServiceOrderId = 1,
            Type = "Lab",
            Name = "Công thức máu",
            Status = "Completed"
        });
        var resultDate = new DateTime(2026, 12, 9, 8, 30, 0, DateTimeKind.Utc);
        db.Context.ImagingResults.Add(new ImagingResult
        {
            ImagingResultId = 5,
            ServiceOrderItemId = 1,
            PatientId = 10,
            ImagingType = "X-quang ngực",
            Description = "Nhu mô phổi thông khí đều.",
            Conclusion = "Chưa ghi nhận tổn thương.",
            ResultDate = resultDate,
            FileUrl = LabResultFileStorage.ImagingFileUrlForItem(1)
        });
        db.Context.LabResults.Add(new LabResult
        {
            LabResultId = 6,
            ServiceOrderItemId = 2,
            PatientId = 10,
            TestName = "Công thức máu",
            Result = "5.2",
            Unit = "G/L",
            ReferenceRange = "4.0-10.0",
            Conclusion = "Trong giới hạn bình thường.",
            ResultDate = resultDate
        });
        await db.Context.SaveChangesAsync();

        var serviceOrderService = new ServiceOrderService(db.Context, null!);
        var items = await serviceOrderService.GetByEncounterAsync(1, 2, isAdmin: false);

        var orderItems = items ?? throw new InvalidOperationException("Expected service order results.");
        var imaging = Assert.Single(orderItems, item => item.Type == "Imaging");
        Assert.Equal("Nhu mô phổi thông khí đều.", imaging.ResultSummary);
        Assert.Equal("Chưa ghi nhận tổn thương.", imaging.Conclusion);
        Assert.Equal(resultDate, imaging.ResultDate);
        Assert.Equal(LabResultFileStorage.ImagingFileUrlForItem(1), imaging.FileUrl);

        var imageResultService = new ImagingResultService(db.Context);
        Assert.NotNull(await imageResultService.GetByServiceOrderItemIdAsync(1, 2, "DOCTOR"));
        Assert.Null(await imageResultService.GetByServiceOrderItemIdAsync(1, 999, "DOCTOR"));

        var lab = Assert.Single(orderItems, item => item.Type == "Lab");
        Assert.Equal("5.2", lab.ResultSummary);
        Assert.Equal("G/L", lab.Unit);
        Assert.Equal("4.0-10.0", lab.ReferenceRange);

        Assert.True(await serviceOrderService.HasCompletedImagingResultAsync(1, 20));
        var updatedImage = await serviceOrderService.UpdateImagingResultFileAsync(
            1,
            20,
            LabResultFileStorage.ImagingFileUrlForItem(1));
        Assert.Equal(LabResultFileStorage.ImagingFileUrlForItem(1), updatedImage!.FileUrl);
        await Assert.ThrowsAsync<UnauthorizedAccessException>(() =>
            serviceOrderService.UpdateImagingResultFileAsync(
                1,
                999,
                LabResultFileStorage.ImagingFileUrlForItem(1)));
    }
}
