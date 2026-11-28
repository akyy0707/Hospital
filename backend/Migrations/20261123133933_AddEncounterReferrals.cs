using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace backend.Migrations
{
    /// <inheritdoc />
    public partial class AddEncounterReferrals : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterColumn<DateTime>(
                name: "CheckedInAt",
                table: "Encounters",
                type: "datetime2",
                nullable: true,
                oldClrType: typeof(DateTime),
                oldType: "datetime2");

            migrationBuilder.CreateTable(
                name: "EncounterReferrals",
                columns: table => new
                {
                    EncounterReferralId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    EncounterId = table.Column<int>(type: "int", nullable: false),
                    FromDepartmentId = table.Column<int>(type: "int", nullable: false),
                    ToDepartmentId = table.Column<int>(type: "int", nullable: false),
                    FromDoctorId = table.Column<int>(type: "int", nullable: false),
                    ToDoctorId = table.Column<int>(type: "int", nullable: false),
                    CreatedByUserId = table.Column<int>(type: "int", nullable: false),
                    Reason = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_EncounterReferrals", x => x.EncounterReferralId);
                    table.ForeignKey(
                        name: "FK_EncounterReferrals_Departments_FromDepartmentId",
                        column: x => x.FromDepartmentId,
                        principalTable: "Departments",
                        principalColumn: "DepartmentId",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_EncounterReferrals_Departments_ToDepartmentId",
                        column: x => x.ToDepartmentId,
                        principalTable: "Departments",
                        principalColumn: "DepartmentId",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_EncounterReferrals_Doctors_FromDoctorId",
                        column: x => x.FromDoctorId,
                        principalTable: "Doctors",
                        principalColumn: "DoctorId",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_EncounterReferrals_Doctors_ToDoctorId",
                        column: x => x.ToDoctorId,
                        principalTable: "Doctors",
                        principalColumn: "DoctorId",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_EncounterReferrals_Encounters_EncounterId",
                        column: x => x.EncounterId,
                        principalTable: "Encounters",
                        principalColumn: "EncounterId",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_EncounterReferrals_Users_CreatedByUserId",
                        column: x => x.CreatedByUserId,
                        principalTable: "Users",
                        principalColumn: "UserId",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_EncounterReferrals_CreatedByUserId",
                table: "EncounterReferrals",
                column: "CreatedByUserId");

            migrationBuilder.CreateIndex(
                name: "IX_EncounterReferrals_EncounterId",
                table: "EncounterReferrals",
                column: "EncounterId");

            migrationBuilder.CreateIndex(
                name: "IX_EncounterReferrals_FromDepartmentId",
                table: "EncounterReferrals",
                column: "FromDepartmentId");

            migrationBuilder.CreateIndex(
                name: "IX_EncounterReferrals_FromDoctorId",
                table: "EncounterReferrals",
                column: "FromDoctorId");

            migrationBuilder.CreateIndex(
                name: "IX_EncounterReferrals_ToDepartmentId",
                table: "EncounterReferrals",
                column: "ToDepartmentId");

            migrationBuilder.CreateIndex(
                name: "IX_EncounterReferrals_ToDoctorId",
                table: "EncounterReferrals",
                column: "ToDoctorId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "EncounterReferrals");

            migrationBuilder.AlterColumn<DateTime>(
                name: "CheckedInAt",
                table: "Encounters",
                type: "datetime2",
                nullable: false,
                defaultValue: new DateTime(1, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified),
                oldClrType: typeof(DateTime),
                oldType: "datetime2",
                oldNullable: true);
        }
    }
}
