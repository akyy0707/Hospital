using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace backend.Migrations
{
    /// <inheritdoc />
    public partial class AddInvoiceItemPrescriptionItem : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "PrescriptionItemId",
                table: "InvoiceItems",
                type: "int",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_InvoiceItems_PrescriptionItemId",
                table: "InvoiceItems",
                column: "PrescriptionItemId");

            migrationBuilder.AddForeignKey(
                name: "FK_InvoiceItems_PrescriptionItems_PrescriptionItemId",
                table: "InvoiceItems",
                column: "PrescriptionItemId",
                principalTable: "PrescriptionItems",
                principalColumn: "PrescriptionItemId",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_InvoiceItems_PrescriptionItems_PrescriptionItemId",
                table: "InvoiceItems");

            migrationBuilder.DropIndex(
                name: "IX_InvoiceItems_PrescriptionItemId",
                table: "InvoiceItems");

            migrationBuilder.DropColumn(
                name: "PrescriptionItemId",
                table: "InvoiceItems");
        }
    }
}
