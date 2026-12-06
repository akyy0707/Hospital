using backend.Data;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace backend.Migrations;

[DbContext(typeof(HospitalDbContext))]
[Migration("20261206124100_AddServiceCatalogPermissions")]
public partial class AddServiceCatalogPermissions : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.Sql("""
            INSERT INTO [RolePermissions] ([RoleId], [Permission])
            SELECT targetRole.[RoleId], targetPermission.[Permission]
            FROM (VALUES
                (N'ACCOUNTANT', N'services.view'),
                (N'ACCOUNTANT', N'services.manage'),
                (N'DOCTOR', N'services.view'),
                (N'PATIENT', N'services.view')
            ) AS targetPermission ([RoleName], [Permission])
            INNER JOIN [Roles] AS targetRole
                ON targetRole.[RoleName] = targetPermission.[RoleName]
            WHERE NOT EXISTS (
                SELECT 1
                FROM [RolePermissions] AS existingPermission
                WHERE existingPermission.[RoleId] = targetRole.[RoleId]
                  AND existingPermission.[Permission] = targetPermission.[Permission]
            );
            """);
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.Sql("""
            DELETE rolePermission
            FROM [RolePermissions] AS rolePermission
            INNER JOIN [Roles] AS targetRole
                ON targetRole.[RoleId] = rolePermission.[RoleId]
            WHERE (targetRole.[RoleName] = N'ACCOUNTANT'
                   AND rolePermission.[Permission] IN (N'services.view', N'services.manage'))
               OR (targetRole.[RoleName] IN (N'DOCTOR', N'PATIENT')
                   AND rolePermission.[Permission] = N'services.view');
            """);
    }
}
