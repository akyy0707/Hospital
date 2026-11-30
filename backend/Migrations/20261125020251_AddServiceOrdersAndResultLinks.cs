using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace backend.Migrations
{
    /// <inheritdoc />
    public partial class AddServiceOrdersAndResultLinks : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterColumn<int>(
                name: "MedicalRecordId",
                table: "LabResults",
                type: "int",
                nullable: true,
                oldClrType: typeof(int),
                oldType: "int");

            migrationBuilder.AddColumn<int>(
                name: "ServiceOrderItemId",
                table: "LabResults",
                type: "int",
                nullable: true);

            migrationBuilder.AlterColumn<int>(
                name: "MedicalRecordId",
                table: "ImagingResults",
                type: "int",
                nullable: true,
                oldClrType: typeof(int),
                oldType: "int");

            migrationBuilder.AddColumn<int>(
                name: "ServiceOrderItemId",
                table: "ImagingResults",
                type: "int",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "ServiceOrders",
                columns: table => new
                {
                    ServiceOrderId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    EncounterId = table.Column<int>(type: "int", nullable: false),
                    DoctorId = table.Column<int>(type: "int", nullable: false),
                    Status = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ServiceOrders", x => x.ServiceOrderId);
                    table.ForeignKey(
                        name: "FK_ServiceOrders_Doctors_DoctorId",
                        column: x => x.DoctorId,
                        principalTable: "Doctors",
                        principalColumn: "DoctorId",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_ServiceOrders_Encounters_EncounterId",
                        column: x => x.EncounterId,
                        principalTable: "Encounters",
                        principalColumn: "EncounterId",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "ServiceOrderItems",
                columns: table => new
                {
                    ServiceOrderItemId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    ServiceOrderId = table.Column<int>(type: "int", nullable: false),
                    Type = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    Name = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Status = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false),
                    OrderedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    StartedAt = table.Column<DateTime>(type: "datetime2", nullable: true),
                    CompletedAt = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ServiceOrderItems", x => x.ServiceOrderItemId);
                    table.ForeignKey(
                        name: "FK_ServiceOrderItems_ServiceOrders_ServiceOrderId",
                        column: x => x.ServiceOrderId,
                        principalTable: "ServiceOrders",
                        principalColumn: "ServiceOrderId",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_LabResults_ServiceOrderItemId",
                table: "LabResults",
                column: "ServiceOrderItemId",
                unique: true,
                filter: "[ServiceOrderItemId] IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_ImagingResults_ServiceOrderItemId",
                table: "ImagingResults",
                column: "ServiceOrderItemId",
                unique: true,
                filter: "[ServiceOrderItemId] IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_ServiceOrderItems_ServiceOrderId",
                table: "ServiceOrderItems",
                column: "ServiceOrderId");

            migrationBuilder.CreateIndex(
                name: "IX_ServiceOrderItems_Type_Status_OrderedAt",
                table: "ServiceOrderItems",
                columns: new[] { "Type", "Status", "OrderedAt" });

            migrationBuilder.CreateIndex(
                name: "IX_ServiceOrders_DoctorId",
                table: "ServiceOrders",
                column: "DoctorId");

            migrationBuilder.CreateIndex(
                name: "IX_ServiceOrders_EncounterId_CreatedAt",
                table: "ServiceOrders",
                columns: new[] { "EncounterId", "CreatedAt" });

            migrationBuilder.AddForeignKey(
                name: "FK_ImagingResults_ServiceOrderItems_ServiceOrderItemId",
                table: "ImagingResults",
                column: "ServiceOrderItemId",
                principalTable: "ServiceOrderItems",
                principalColumn: "ServiceOrderItemId",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_LabResults_ServiceOrderItems_ServiceOrderItemId",
                table: "LabResults",
                column: "ServiceOrderItemId",
                principalTable: "ServiceOrderItems",
                principalColumn: "ServiceOrderItemId",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_ImagingResults_ServiceOrderItems_ServiceOrderItemId",
                table: "ImagingResults");

            migrationBuilder.DropForeignKey(
                name: "FK_LabResults_ServiceOrderItems_ServiceOrderItemId",
                table: "LabResults");

            migrationBuilder.DropTable(
                name: "ServiceOrderItems");

            migrationBuilder.DropTable(
                name: "ServiceOrders");

            migrationBuilder.DropIndex(
                name: "IX_LabResults_ServiceOrderItemId",
                table: "LabResults");

            migrationBuilder.DropIndex(
                name: "IX_ImagingResults_ServiceOrderItemId",
                table: "ImagingResults");

            migrationBuilder.DropColumn(
                name: "ServiceOrderItemId",
                table: "LabResults");

            migrationBuilder.DropColumn(
                name: "ServiceOrderItemId",
                table: "ImagingResults");

            migrationBuilder.AlterColumn<int>(
                name: "MedicalRecordId",
                table: "LabResults",
                type: "int",
                nullable: false,
                defaultValue: 0,
                oldClrType: typeof(int),
                oldType: "int",
                oldNullable: true);

            migrationBuilder.AlterColumn<int>(
                name: "MedicalRecordId",
                table: "ImagingResults",
                type: "int",
                nullable: false,
                defaultValue: 0,
                oldClrType: typeof(int),
                oldType: "int",
                oldNullable: true);
        }
    }
}
