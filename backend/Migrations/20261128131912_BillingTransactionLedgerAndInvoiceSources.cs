using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace backend.Migrations
{
    /// <inheritdoc />
    public partial class BillingTransactionLedgerAndInvoiceSources : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Invoices_Users_CreatedByUserId",
                table: "Invoices");

            migrationBuilder.DropForeignKey(
                name: "FK_Payments_Users_ReceivedByUserId",
                table: "Payments");

            migrationBuilder.DropIndex(
                name: "IX_Payments_IdempotencyKey",
                table: "Payments");

            migrationBuilder.DropIndex(
                name: "IX_Payments_ReceivedByUserId",
                table: "Payments");

            migrationBuilder.RenameColumn(
                name: "PaidAt",
                table: "Payments",
                newName: "CreatedAt");

            migrationBuilder.RenameColumn(
                name: "CreatedByUserId",
                table: "Invoices",
                newName: "CashierUserId");

            migrationBuilder.RenameIndex(
                name: "IX_Invoices_CreatedByUserId",
                table: "Invoices",
                newName: "IX_Invoices_CashierUserId");

            migrationBuilder.RenameColumn(
                name: "SourceId",
                table: "InvoiceItems",
                newName: "ServiceOrderItemId");

            migrationBuilder.RenameColumn(
                name: "ReceivedByUserId",
                table: "Payments",
                newName: "ReceiverUserId");

            migrationBuilder.AlterColumn<int>(
                name: "ReceiverUserId",
                table: "Payments",
                type: "int",
                nullable: true,
                oldClrType: typeof(int),
                oldType: "int",
                oldNullable: false);

            migrationBuilder.AddColumn<string>(
                name: "Status",
                table: "Payments",
                type: "nvarchar(30)",
                maxLength: 30,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "DispensationItemId",
                table: "InvoiceItems",
                type: "int",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "PaymentTransactions",
                columns: table => new
                {
                    TransactionId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    PaymentId = table.Column<int>(type: "int", nullable: false),
                    ProcessorUserId = table.Column<int>(type: "int", nullable: false),
                    TransactionType = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false),
                    Status = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false),
                    IdempotencyKey = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    ReferenceNumber = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    Reason = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    FailureMessage = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    Amount = table.Column<decimal>(type: "decimal(18,2)", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PaymentTransactions", x => x.TransactionId);
                    table.ForeignKey(
                        name: "FK_PaymentTransactions_Payments_PaymentId",
                        column: x => x.PaymentId,
                        principalTable: "Payments",
                        principalColumn: "PaymentId",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_PaymentTransactions_Users_ProcessorUserId",
                        column: x => x.ProcessorUserId,
                        principalTable: "Users",
                        principalColumn: "UserId",
                        onDelete: ReferentialAction.Restrict);
                });

            // ServiceOrderItems có thể đã được migration 20261125020251 tạo theo dạng mới
            // (ServiceOrderId/Type/Name...). Chỉ tạo bảng dạng cũ khi bảng chưa tồn tại.
            migrationBuilder.Sql(@"
IF OBJECT_ID(N'dbo.ServiceOrderItems', N'U') IS NULL
BEGIN
    CREATE TABLE [ServiceOrderItems] (
        [ServiceOrderItemId] int NOT NULL IDENTITY,
        [EncounterId] int NOT NULL,
        [ServiceId] int NULL,
        [Description] nvarchar(200) NOT NULL,
        [Quantity] int NOT NULL,
        [UnitPrice] decimal(18,2) NOT NULL,
        [CreatedAt] datetime2 NOT NULL,
        CONSTRAINT [PK_ServiceOrderItems] PRIMARY KEY ([ServiceOrderItemId]),
        CONSTRAINT [FK_ServiceOrderItems_Encounters_EncounterId] FOREIGN KEY ([EncounterId]) REFERENCES [Encounters] ([EncounterId]) ON DELETE NO ACTION,
        CONSTRAINT [FK_ServiceOrderItems_Services_ServiceId] FOREIGN KEY ([ServiceId]) REFERENCES [Services] ([ServiceId]) ON DELETE NO ACTION
    );
    CREATE INDEX [IX_ServiceOrderItems_EncounterId] ON [ServiceOrderItems] ([EncounterId]);
    CREATE INDEX [IX_ServiceOrderItems_ServiceId] ON [ServiceOrderItems] ([ServiceId]);
END;
");

            migrationBuilder.CreateIndex(
                name: "IX_Payments_ReceiverUserId",
                table: "Payments",
                column: "ReceiverUserId");

            migrationBuilder.CreateIndex(
                name: "IX_InvoiceItems_DispensationItemId",
                table: "InvoiceItems",
                column: "DispensationItemId");

            migrationBuilder.CreateIndex(
                name: "IX_InvoiceItems_ServiceOrderItemId",
                table: "InvoiceItems",
                column: "ServiceOrderItemId");

            migrationBuilder.CreateIndex(
                name: "IX_PaymentTransactions_IdempotencyKey",
                table: "PaymentTransactions",
                column: "IdempotencyKey",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_PaymentTransactions_PaymentId",
                table: "PaymentTransactions",
                column: "PaymentId");

            migrationBuilder.CreateIndex(
                name: "IX_PaymentTransactions_ProcessorUserId",
                table: "PaymentTransactions",
                column: "ProcessorUserId");

            migrationBuilder.AddForeignKey(
                name: "FK_Invoices_Users_CashierUserId",
                table: "Invoices",
                column: "CashierUserId",
                principalTable: "Users",
                principalColumn: "UserId",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_Payments_Users_ReceiverUserId",
                table: "Payments",
                column: "ReceiverUserId",
                principalTable: "Users",
                principalColumn: "UserId",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.Sql(
                """
                INSERT INTO [PaymentTransactions]
                    ([PaymentId], [ProcessorUserId], [TransactionType], [Status], [IdempotencyKey],
                     [ReferenceNumber], [Amount], [CreatedAt])
                SELECT [PaymentId], [ReceiverUserId], N'PAYMENT', N'SUCCEEDED',
                       CONCAT(N'LEGACY-P-', CONVERT(nvarchar(20), [PaymentId])),
                       [ReferenceNumber], [Amount], [CreatedAt]
                FROM [Payments];

                INSERT INTO [PaymentTransactions]
                    ([PaymentId], [ProcessorUserId], [TransactionType], [Status], [IdempotencyKey],
                     [Reason], [Amount], [CreatedAt])
                SELECT [PaymentId], [ProcessedByUserId], N'REFUND', N'SUCCEEDED',
                       CONCAT(N'LEGACY-R-', CONVERT(nvarchar(20), [RefundId])),
                       [Reason], [Amount], [RefundedAt]
                FROM [Refunds];

                IF COL_LENGTH('dbo.ServiceOrderItems', 'EncounterId') IS NOT NULL
                BEGIN
                    -- Bảng dạng cũ: chép dòng dịch vụ của hóa đơn sang ServiceOrderItems.
                    EXEC(N'
                    SET IDENTITY_INSERT [ServiceOrderItems] ON;
                    INSERT INTO [ServiceOrderItems]
                        ([ServiceOrderItemId], [EncounterId], [ServiceId], [Description],
                         [Quantity], [UnitPrice], [CreatedAt])
                    SELECT item.[InvoiceItemId], invoice.[EncounterId],
                           CASE WHEN item.[SourceType] = N''SERVICE'' AND service.[ServiceId] IS NOT NULL
                                THEN service.[ServiceId] ELSE NULL END,
                           item.[Description], item.[Quantity], item.[UnitPrice], invoice.[CreatedAt]
                    FROM [InvoiceItems] item
                    INNER JOIN [Invoices] invoice ON invoice.[InvoiceId] = item.[InvoiceId]
                    LEFT JOIN [Services] service ON service.[ServiceId] = item.[ServiceOrderItemId]
                    LEFT JOIN [DispensationItems] dispensation
                        ON dispensation.[DispensationItemId] = item.[ServiceOrderItemId]
                    WHERE item.[SourceType] <> N''MEDICINE'' OR dispensation.[DispensationItemId] IS NULL;
                    SET IDENTITY_INSERT [ServiceOrderItems] OFF;
                    
                    UPDATE item
                    SET item.[ServiceOrderItemId] = item.[InvoiceItemId]
                    FROM [InvoiceItems] item
                    LEFT JOIN [DispensationItems] dispensation
                        ON dispensation.[DispensationItemId] = item.[ServiceOrderItemId]
                    WHERE item.[SourceType] <> N''MEDICINE'' OR dispensation.[DispensationItemId] IS NULL;
                    ');
                END
                ELSE
                BEGIN
                    -- Bảng dạng mới: không có cột để chép, chỉ bỏ liên kết nguồn của dòng dịch vụ cũ.
                    UPDATE item
                    SET item.[ServiceOrderItemId] = NULL
                    FROM [InvoiceItems] item
                    LEFT JOIN [DispensationItems] dispensation
                        ON dispensation.[DispensationItemId] = item.[ServiceOrderItemId]
                    WHERE item.[SourceType] <> N'MEDICINE' OR dispensation.[DispensationItemId] IS NULL;
                END;

                UPDATE item
                SET item.[DispensationItemId] = item.[ServiceOrderItemId],
                    item.[ServiceOrderItemId] = NULL
                FROM [InvoiceItems] item
                INNER JOIN [DispensationItems] dispensation
                    ON dispensation.[DispensationItemId] = item.[ServiceOrderItemId]
                WHERE item.[SourceType] = N'MEDICINE';

                UPDATE payment
                SET [Status] = CASE
                    WHEN COALESCE(refunds.[Refunded], 0) >= payment.[Amount] THEN N'REFUNDED'
                    WHEN COALESCE(refunds.[Refunded], 0) > 0 THEN N'PARTIALLY_REFUNDED'
                    ELSE N'SUCCEEDED'
                END
                FROM [Payments] payment
                OUTER APPLY (
                    SELECT SUM([Amount]) AS [Refunded]
                    FROM [PaymentTransactions]
                    WHERE [PaymentId] = payment.[PaymentId]
                      AND [TransactionType] = N'REFUND'
                      AND [Status] = N'SUCCEEDED'
                ) refunds;

                UPDATE invoice
                SET [Status] = CASE
                    WHEN totals.[Refunded] >= totals.[Paid] AND totals.[Refunded] > 0 THEN N'Refunded'
                    WHEN totals.[Refunded] > 0 THEN N'PartiallyRefunded'
                    WHEN totals.[Paid] >= invoice.[TotalAmount] THEN N'Paid'
                    WHEN totals.[Paid] > 0 THEN N'PartiallyPaid'
                    ELSE N'Unpaid'
                END
                FROM [Invoices] invoice
                OUTER APPLY (
                    SELECT
                        COALESCE(SUM(CASE WHEN ledger.[TransactionType] = N'PAYMENT'
                                               AND ledger.[Status] = N'SUCCEEDED'
                                          THEN ledger.[Amount] ELSE 0 END), 0) AS [Paid],
                        COALESCE(SUM(CASE WHEN ledger.[TransactionType] = N'REFUND'
                                               AND ledger.[Status] = N'SUCCEEDED'
                                          THEN ledger.[Amount] ELSE 0 END), 0) AS [Refunded]
                    FROM [Payments] payment
                    INNER JOIN [PaymentTransactions] ledger
                        ON ledger.[PaymentId] = payment.[PaymentId]
                    WHERE payment.[InvoiceId] = invoice.[InvoiceId]
                ) totals;
                """);

            migrationBuilder.AlterColumn<string>(
                name: "Status",
                table: "Payments",
                type: "nvarchar(30)",
                maxLength: 30,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(30)",
                oldMaxLength: 30,
                oldNullable: true);

            migrationBuilder.AddForeignKey(
                name: "FK_InvoiceItems_DispensationItems_DispensationItemId",
                table: "InvoiceItems",
                column: "DispensationItemId",
                principalTable: "DispensationItems",
                principalColumn: "DispensationItemId",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_InvoiceItems_ServiceOrderItems_ServiceOrderItemId",
                table: "InvoiceItems",
                column: "ServiceOrderItemId",
                principalTable: "ServiceOrderItems",
                principalColumn: "ServiceOrderItemId",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.DropTable(
                name: "Refunds");

            migrationBuilder.DropColumn(
                name: "IdempotencyKey",
                table: "Payments");

            migrationBuilder.DropColumn(
                name: "SourceType",
                table: "InvoiceItems");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_InvoiceItems_DispensationItems_DispensationItemId",
                table: "InvoiceItems");

            migrationBuilder.DropForeignKey(
                name: "FK_InvoiceItems_ServiceOrderItems_ServiceOrderItemId",
                table: "InvoiceItems");

            migrationBuilder.DropForeignKey(
                name: "FK_Invoices_Users_CashierUserId",
                table: "Invoices");

            migrationBuilder.DropForeignKey(
                name: "FK_Payments_Users_ReceiverUserId",
                table: "Payments");

            migrationBuilder.DropTable(
                name: "PaymentTransactions");

            migrationBuilder.DropTable(
                name: "ServiceOrderItems");

            migrationBuilder.DropIndex(
                name: "IX_Payments_ReceiverUserId",
                table: "Payments");

            migrationBuilder.DropIndex(
                name: "IX_InvoiceItems_DispensationItemId",
                table: "InvoiceItems");

            migrationBuilder.DropIndex(
                name: "IX_InvoiceItems_ServiceOrderItemId",
                table: "InvoiceItems");

            migrationBuilder.DropColumn(
                name: "ReceiverUserId",
                table: "Payments");

            migrationBuilder.DropColumn(
                name: "Status",
                table: "Payments");

            migrationBuilder.DropColumn(
                name: "DispensationItemId",
                table: "InvoiceItems");

            migrationBuilder.RenameColumn(
                name: "CreatedAt",
                table: "Payments",
                newName: "PaidAt");

            migrationBuilder.RenameColumn(
                name: "CashierUserId",
                table: "Invoices",
                newName: "CreatedByUserId");

            migrationBuilder.RenameIndex(
                name: "IX_Invoices_CashierUserId",
                table: "Invoices",
                newName: "IX_Invoices_CreatedByUserId");

            migrationBuilder.RenameColumn(
                name: "ServiceOrderItemId",
                table: "InvoiceItems",
                newName: "SourceId");

            migrationBuilder.AddColumn<string>(
                name: "IdempotencyKey",
                table: "Payments",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<int>(
                name: "ReceivedByUserId",
                table: "Payments",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<string>(
                name: "SourceType",
                table: "InvoiceItems",
                type: "nvarchar(30)",
                maxLength: 30,
                nullable: false,
                defaultValue: "");

            migrationBuilder.CreateTable(
                name: "Refunds",
                columns: table => new
                {
                    RefundId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    PaymentId = table.Column<int>(type: "int", nullable: false),
                    ProcessedByUserId = table.Column<int>(type: "int", nullable: false),
                    Amount = table.Column<decimal>(type: "decimal(18,2)", nullable: false),
                    IdempotencyKey = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Reason = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                    RefundedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Refunds", x => x.RefundId);
                    table.ForeignKey(
                        name: "FK_Refunds_Payments_PaymentId",
                        column: x => x.PaymentId,
                        principalTable: "Payments",
                        principalColumn: "PaymentId",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Refunds_Users_ProcessedByUserId",
                        column: x => x.ProcessedByUserId,
                        principalTable: "Users",
                        principalColumn: "UserId",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Payments_IdempotencyKey",
                table: "Payments",
                column: "IdempotencyKey",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Payments_ReceivedByUserId",
                table: "Payments",
                column: "ReceivedByUserId");

            migrationBuilder.CreateIndex(
                name: "IX_Refunds_IdempotencyKey",
                table: "Refunds",
                column: "IdempotencyKey",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Refunds_PaymentId",
                table: "Refunds",
                column: "PaymentId");

            migrationBuilder.CreateIndex(
                name: "IX_Refunds_ProcessedByUserId",
                table: "Refunds",
                column: "ProcessedByUserId");

            migrationBuilder.AddForeignKey(
                name: "FK_Invoices_Users_CreatedByUserId",
                table: "Invoices",
                column: "CreatedByUserId",
                principalTable: "Users",
                principalColumn: "UserId",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_Payments_Users_ReceivedByUserId",
                table: "Payments",
                column: "ReceivedByUserId",
                principalTable: "Users",
                principalColumn: "UserId",
                onDelete: ReferentialAction.Restrict);
        }
    }
}
