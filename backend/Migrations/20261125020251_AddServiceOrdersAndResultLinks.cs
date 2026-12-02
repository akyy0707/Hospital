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
            migrationBuilder.Sql(@"
IF COL_LENGTH('dbo.LabResults', 'MedicalRecordId') IS NOT NULL
    ALTER TABLE [LabResults] ALTER COLUMN [MedicalRecordId] int NULL;
IF COL_LENGTH('dbo.LabResults', 'ServiceOrderItemId') IS NULL
    ALTER TABLE [LabResults] ADD [ServiceOrderItemId] int NULL;

IF COL_LENGTH('dbo.ImagingResults', 'MedicalRecordId') IS NOT NULL
    ALTER TABLE [ImagingResults] ALTER COLUMN [MedicalRecordId] int NULL;
IF COL_LENGTH('dbo.ImagingResults', 'ServiceOrderItemId') IS NULL
    ALTER TABLE [ImagingResults] ADD [ServiceOrderItemId] int NULL;
");

            migrationBuilder.Sql(@"
IF OBJECT_ID(N'dbo.ServiceOrders', N'U') IS NULL
BEGIN
    CREATE TABLE [ServiceOrders] (
        [ServiceOrderId] int NOT NULL IDENTITY,
        [EncounterId] int NOT NULL,
        [DoctorId] int NOT NULL,
        [Status] nvarchar(30) NOT NULL,
        [CreatedAt] datetime2 NOT NULL CONSTRAINT [DF_ServiceOrders_CreatedAt] DEFAULT (GETUTCDATE()),
        CONSTRAINT [PK_ServiceOrders] PRIMARY KEY ([ServiceOrderId]),
        CONSTRAINT [FK_ServiceOrders_Doctors_DoctorId] FOREIGN KEY ([DoctorId]) REFERENCES [Doctors] ([DoctorId]) ON DELETE NO ACTION,
        CONSTRAINT [FK_ServiceOrders_Encounters_EncounterId] FOREIGN KEY ([EncounterId]) REFERENCES [Encounters] ([EncounterId]) ON DELETE NO ACTION
    );
    CREATE INDEX [IX_ServiceOrders_DoctorId] ON [ServiceOrders] ([DoctorId]);
    CREATE INDEX [IX_ServiceOrders_EncounterId_CreatedAt] ON [ServiceOrders] ([EncounterId], [CreatedAt]);
END;
");

            migrationBuilder.Sql(@"
IF OBJECT_ID(N'dbo.ServiceOrderItems', N'U') IS NULL
BEGIN
    CREATE TABLE [ServiceOrderItems] (
        [ServiceOrderItemId] int NOT NULL IDENTITY,
        [ServiceOrderId] int NOT NULL,
        [Type] nvarchar(20) NOT NULL,
        [Name] nvarchar(200) NOT NULL,
        [Status] nvarchar(30) NOT NULL,
        [OrderedAt] datetime2 NOT NULL,
        [StartedAt] datetime2 NULL,
        [CompletedAt] datetime2 NULL,
        CONSTRAINT [PK_ServiceOrderItems] PRIMARY KEY ([ServiceOrderItemId]),
        CONSTRAINT [FK_ServiceOrderItems_ServiceOrders_ServiceOrderId] FOREIGN KEY ([ServiceOrderId]) REFERENCES [ServiceOrders] ([ServiceOrderId]) ON DELETE NO ACTION
    );
END
ELSE IF COL_LENGTH('dbo.ServiceOrderItems', 'ServiceOrderId') IS NULL
BEGIN
    ALTER TABLE [ServiceOrderItems] ADD
        [ServiceOrderId] int NULL,
        [Type] nvarchar(20) NULL,
        [Name] nvarchar(200) NULL,
        [Status] nvarchar(30) NULL,
        [OrderedAt] datetime2 NULL,
        [StartedAt] datetime2 NULL,
        [CompletedAt] datetime2 NULL;
END;
");

            AddLegacyDataStep(migrationBuilder, @"
    INSERT [ServiceOrders] ([EncounterId], [DoctorId], [Status], [CreatedAt])
    SELECT DISTINCT e.[EncounterId], e.[DoctorId], 'Completed',
           COALESCE(MIN(soi.[CreatedAt]) OVER (PARTITION BY soi.[EncounterId]), GETUTCDATE())
    FROM [ServiceOrderItems] soi
    JOIN [Encounters] e ON e.[EncounterId] = soi.[EncounterId]
    WHERE NOT EXISTS (
        SELECT 1 FROM [ServiceOrders] so
        WHERE so.[EncounterId] = e.[EncounterId] AND so.[DoctorId] = e.[DoctorId]);

    UPDATE soi
    SET [ServiceOrderId] = so.[ServiceOrderId],
        [Type] = 'Lab',
        [Name] = LEFT(soi.[Description], 200),
        [Status] = 'Completed',
        [OrderedAt] = soi.[CreatedAt],
        [StartedAt] = soi.[CreatedAt],
        [CompletedAt] = soi.[CreatedAt]
    FROM [ServiceOrderItems] soi
    JOIN [Encounters] e ON e.[EncounterId] = soi.[EncounterId]
    JOIN [ServiceOrders] so ON so.[EncounterId] = e.[EncounterId] AND so.[DoctorId] = e.[DoctorId];
");

            AddLegacyDataStep(migrationBuilder, @"
    DECLARE @FkName nvarchar(128);
    DECLARE fk_cursor CURSOR FOR
        SELECT f.[name]
        FROM sys.foreign_keys f
        WHERE f.[parent_object_id] = OBJECT_ID(N'dbo.ServiceOrderItems');
    OPEN fk_cursor;
    FETCH NEXT FROM fk_cursor INTO @FkName;
    WHILE @@FETCH_STATUS = 0
    BEGIN
        EXEC('ALTER TABLE [ServiceOrderItems] DROP CONSTRAINT [' + @FkName + ']');
        FETCH NEXT FROM fk_cursor INTO @FkName;
    END;
    CLOSE fk_cursor;
    DEALLOCATE fk_cursor;

    DECLARE @IndexName nvarchar(128);
    DECLARE index_cursor CURSOR FOR
        SELECT i.[name]
        FROM sys.indexes i
        WHERE i.[object_id] = OBJECT_ID(N'dbo.ServiceOrderItems')
          AND i.[index_id] > 1
          AND i.[is_hypothetical] = 0;
    OPEN index_cursor;
    FETCH NEXT FROM index_cursor INTO @IndexName;
    WHILE @@FETCH_STATUS = 0
    BEGIN
        EXEC('DROP INDEX [' + @IndexName + '] ON [ServiceOrderItems]');
        FETCH NEXT FROM index_cursor INTO @IndexName;
    END;
    CLOSE index_cursor;
    DEALLOCATE index_cursor;

    ALTER TABLE [ServiceOrderItems] ALTER COLUMN [ServiceOrderId] int NOT NULL;
    ALTER TABLE [ServiceOrderItems] ALTER COLUMN [Type] nvarchar(20) NOT NULL;
    ALTER TABLE [ServiceOrderItems] ALTER COLUMN [Name] nvarchar(200) NOT NULL;
    ALTER TABLE [ServiceOrderItems] ALTER COLUMN [Status] nvarchar(30) NOT NULL;
    ALTER TABLE [ServiceOrderItems] ALTER COLUMN [OrderedAt] datetime2 NOT NULL;

    ALTER TABLE [ServiceOrderItems] DROP COLUMN [EncounterId], [ServiceId], [Description], [Quantity], [UnitPrice], [CreatedAt];

    ALTER TABLE [ServiceOrderItems]
        ADD CONSTRAINT [FK_ServiceOrderItems_ServiceOrders_ServiceOrderId]
        FOREIGN KEY ([ServiceOrderId]) REFERENCES [ServiceOrders] ([ServiceOrderId]) ON DELETE NO ACTION;
");

            migrationBuilder.Sql(@"
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_ServiceOrderItems_ServiceOrderId' AND object_id = OBJECT_ID('dbo.ServiceOrderItems'))
    CREATE INDEX [IX_ServiceOrderItems_ServiceOrderId] ON [ServiceOrderItems] ([ServiceOrderId]);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_ServiceOrderItems_Type_Status_OrderedAt' AND object_id = OBJECT_ID('dbo.ServiceOrderItems'))
    CREATE INDEX [IX_ServiceOrderItems_Type_Status_OrderedAt] ON [ServiceOrderItems] ([Type], [Status], [OrderedAt]);
");

            migrationBuilder.Sql(@"
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_LabResults_ServiceOrderItemId' AND object_id = OBJECT_ID('dbo.LabResults'))
    CREATE UNIQUE INDEX [IX_LabResults_ServiceOrderItemId] ON [LabResults] ([ServiceOrderItemId]) WHERE [ServiceOrderItemId] IS NOT NULL;
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_ImagingResults_ServiceOrderItemId' AND object_id = OBJECT_ID('dbo.ImagingResults'))
    CREATE UNIQUE INDEX [IX_ImagingResults_ServiceOrderItemId] ON [ImagingResults] ([ServiceOrderItemId]) WHERE [ServiceOrderItemId] IS NOT NULL;
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = 'FK_ImagingResults_ServiceOrderItems_ServiceOrderItemId')
    ALTER TABLE [ImagingResults] ADD CONSTRAINT [FK_ImagingResults_ServiceOrderItems_ServiceOrderItemId] FOREIGN KEY ([ServiceOrderItemId]) REFERENCES [ServiceOrderItems] ([ServiceOrderItemId]) ON DELETE NO ACTION;
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = 'FK_LabResults_ServiceOrderItems_ServiceOrderItemId')
    ALTER TABLE [LabResults] ADD CONSTRAINT [FK_LabResults_ServiceOrderItems_ServiceOrderItemId] FOREIGN KEY ([ServiceOrderItemId]) REFERENCES [ServiceOrderItems] ([ServiceOrderItemId]) ON DELETE NO ACTION;
");
        }

        /// <summary>
        /// Chạy bước chuyển dữ liệu từ bảng ServiceOrderItems kiểu cũ (có cột EncounterId).
        /// SQL Server kiểm tra tên cột khi biên dịch batch nếu bảng đã tồn tại, nên mã được chạy
        /// bằng EXEC để chỉ biên dịch khi bảng thật sự còn cột cũ. Trên database mới bước này bị bỏ qua.
        /// </summary>
        private static void AddLegacyDataStep(MigrationBuilder migrationBuilder, string sql)
        {
            migrationBuilder.Sql(
                "IF COL_LENGTH('dbo.ServiceOrderItems', 'EncounterId') IS NOT NULL\n" +
                "    EXEC(N'" + sql.Replace("'", "''") + "');");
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
