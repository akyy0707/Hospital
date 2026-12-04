using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace backend.Migrations
{
    /// <inheritdoc />
    public partial class AddStaffShiftSchedules : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "StaffShiftSchedules",
                columns: table => new
                {
                    StaffShiftScheduleId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    StaffUserId = table.Column<int>(type: "int", nullable: false),
                    WorkDate = table.Column<DateOnly>(type: "date", nullable: false),
                    StartTime = table.Column<TimeSpan>(type: "time", nullable: false),
                    EndTime = table.Column<TimeSpan>(type: "time", nullable: false),
                    WorkArea = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: true),
                    TaskDetails = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    StaffNote = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    HrNote = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    Status = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_StaffShiftSchedules", x => x.StaffShiftScheduleId);
                    table.ForeignKey(
                        name: "FK_StaffShiftSchedules_Users_StaffUserId",
                        column: x => x.StaffUserId,
                        principalTable: "Users",
                        principalColumn: "UserId",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_StaffShiftSchedules_StaffUserId_WorkDate",
                table: "StaffShiftSchedules",
                columns: new[] { "StaffUserId", "WorkDate" });

            migrationBuilder.Sql("""
                INSERT INTO RolePermissions (RoleId, Permission)
                SELECT r.RoleId, grants.Permission
                FROM (VALUES
                    ('HR_MANAGER', 'staff-schedules.access'),
                    ('DOCTOR', 'staff-schedules.access'),
                    ('NURSE', 'staff-schedules.access'),
                    ('RECEPTIONIST', 'staff-schedules.access'),
                    ('TECHNICIAN', 'staff-schedules.access'),
                    ('PHARMACIST', 'staff-schedules.access'),
                    ('CASHIER', 'staff-schedules.access'),
                    ('ACCOUNTANT', 'staff-schedules.access'),
                    ('HR_MANAGER', 'staff-schedules.manage'),
                    ('HR_MANAGER', 'doctor-schedules.manage')
                ) AS grants (RoleName, Permission)
                INNER JOIN Roles r ON r.RoleName = grants.RoleName
                WHERE NOT EXISTS (
                    SELECT 1
                    FROM RolePermissions existing
                    WHERE existing.RoleId = r.RoleId
                      AND existing.Permission = grants.Permission
                );
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                DELETE FROM RolePermissions
                WHERE Permission IN ('staff-schedules.access', 'staff-schedules.manage', 'doctor-schedules.manage');
                """);

            migrationBuilder.DropTable(
                name: "StaffShiftSchedules");
        }
    }
}
