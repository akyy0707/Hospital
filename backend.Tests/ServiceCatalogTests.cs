using backend.Data;
using backend.DTOs.Services;
using backend.Models;
using backend.Services.ServiceService;

namespace backend.Tests;

public class ServiceCatalogTests
{
    [Fact]
    public async Task Admin_operations_create_update_and_archive_services_without_hiding_them_from_management()
    {
        using var db = new TestDb();
        db.Context.Departments.Add(new Department
        {
            DepartmentId = 1,
            DepartmentName = "Nội khoa",
            IsActive = true
        });
        await db.Context.SaveChangesAsync();

        var catalog = new ServiceService(db.Context);
        var created = await catalog.CreateAsync(new CreateServiceDto
        {
            DepartmentId = 1,
            ServiceName = "Khám tổng quát",
            Price = 250000,
            DurationMinutes = 30
        });

        Assert.Equal("Nội khoa", created.DepartmentName);
        Assert.Single(await catalog.GetAllAsync());

        var updated = await catalog.UpdateAsync(created.ServiceId, new UpdateServiceDto
        {
            DepartmentId = 1,
            ServiceName = "Khám sức khỏe tổng quát",
            Description = "Khám ban đầu",
            Price = 300000,
            DurationMinutes = 45,
            IsActive = true
        });
        Assert.Equal("Khám sức khỏe tổng quát", updated!.ServiceName);

        Assert.True(await catalog.DeleteAsync(created.ServiceId));
        Assert.Empty(await catalog.GetAllAsync());
        var archived = Assert.Single(await catalog.GetAllForManagementAsync());
        Assert.False(archived.IsActive);
        Assert.False(await catalog.DeleteAsync(int.MaxValue));
    }

    [Fact]
    public async Task Create_rejects_missing_department_and_duplicate_name_within_department()
    {
        using var db = new TestDb();
        db.Context.Departments.Add(new Department
        {
            DepartmentId = 1,
            DepartmentName = "Nội khoa",
            IsActive = true
        });
        await db.Context.SaveChangesAsync();
        var catalog = new ServiceService(db.Context);

        await Assert.ThrowsAsync<InvalidOperationException>(() => catalog.CreateAsync(
            new CreateServiceDto { DepartmentId = 999, ServiceName = "Khám", Price = 100000 }));
        await catalog.CreateAsync(new CreateServiceDto
        {
            DepartmentId = 1,
            ServiceName = "Khám",
            Price = 100000
        });
        await Assert.ThrowsAsync<InvalidOperationException>(() => catalog.CreateAsync(
            new CreateServiceDto { DepartmentId = 1, ServiceName = " khám ", Price = 100000 }));
    }
}
