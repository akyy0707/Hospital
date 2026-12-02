# 🏥 Hospital Management System

Hệ thống quản lý bệnh viện được xây dựng theo mô hình **ASP.NET Core Web API + Entity Framework Core + SQL Server**, phục vụ quản lý bệnh nhân, bác sĩ, khoa, lịch khám, đặt lịch hẹn, hồ sơ bệnh án, đơn thuốc, kết quả xét nghiệm và các nội dung thông tin bệnh viện.

## 📌 Công nghệ sử dụng

### Backend

* ASP.NET Core Web API
* .NET 10
* Entity Framework Core 10
* SQL Server
* Swagger / OpenAPI
* C# 14

### Database

* Microsoft SQL Server
* Entity Framework Core Code First
* EF Core Migration

### Kiến trúc

Project sử dụng kiến trúc:

```text
Model
   ↓
Service
   ↓
Controller
   ↓
API
```

Trong đó:

* **Model**: Đại diện cho các bảng dữ liệu.
* **Service**: Xử lý nghiệp vụ.
* **Controller**: Tiếp nhận HTTP Request và trả HTTP Response.
* **DbContext**: Quản lý kết nối và thao tác với SQL Server.

---

# 📁 Cấu trúc Project

```text
Hospital/
│
├── backend/
│   │
│   ├── Controllers/
│   │
│   ├── Data/
│   │   └── HospitalDbContext.cs
│   │
│   ├── Models/
│   │   ├── User.cs
│   │   ├── Role.cs
│   │   ├── UserRole.cs
│   │   ├── Patient.cs
│   │   ├── Doctor.cs
│   │   ├── Department.cs
│   │   ├── Service.cs
│   │   ├── DoctorSchedule.cs
│   │   ├── AppointmentSlot.cs
│   │   ├── Appointment.cs
│   │   ├── MedicalRecord.cs
│   │   ├── Diagnosis.cs
│   │   ├── Medicine.cs
│   │   ├── Prescription.cs
│   │   ├── PrescriptionItem.cs
│   │   ├── LabResult.cs
│   │   ├── ImagingResult.cs
│   │   ├── News.cs
│   │   ├── HealthArticle.cs
│   │   └── Notification.cs
│   │
│   ├── Services/
│   │
│   ├── Migrations/
│   │
│   ├── Properties/
│   │
│   ├── appsettings.json
│   ├── Program.cs
│   └── backend.csproj
│
└── README.md
```

---

# 🚀 1. Clone Project

Mở **PowerShell** hoặc Terminal.

Clone repository:

```powershell
git clone https://github.com/tuanPeo27/Hospital.git
```

Di chuyển vào project:

```powershell
cd Hospital
```

Nếu repository đã có thư mục `backend`:

```powershell
cd backend
```

Kiểm tra project:

```powershell
dir
```

Bạn phải thấy file:

```text
backend.csproj
Program.cs
appsettings.json
Models/
Data/
```

---

# 🔧 2. Kiểm tra .NET SDK

Project sử dụng **.NET 10**.

Kiểm tra:

```powershell
dotnet --version
```

Ví dụ:

```text
10.0.12
```

Kiểm tra các SDK đã cài:

```powershell
dotnet --list-sdks
```

Nếu máy chưa có .NET 10 SDK, cài **.NET 10 SDK** trước khi tiếp tục.

---

# 📦 3. Restore Dependencies

Sau khi clone project, chạy:

```powershell
dotnet restore
```

Sau đó build:

```powershell
dotnet build
```

Nếu hiển thị:

```text
Build succeeded.
```

thì backend đã build thành công.

---

# 📚 4. Cài các package cần thiết

Project sử dụng Entity Framework Core và SQL Server.

Cài EF Core:

```powershell
dotnet add package Microsoft.EntityFrameworkCore --version 10.0.12
```

Cài SQL Server provider:

```powershell
dotnet add package Microsoft.EntityFrameworkCore.SqlServer --version 10.0.12
```

Cài EF Core Design:

```powershell
dotnet add package Microsoft.EntityFrameworkCore.Design --version 10.0.12
```

Cài Swagger:

```powershell
dotnet add package Swashbuckle.AspNetCore --version 10.0.1
```

Sau đó:

```powershell
dotnet restore
```

và:

```powershell
dotnet build
```

---

# 🛠️ 5. Cài Entity Framework CLI

Kiểm tra:

```powershell
dotnet ef --version
```

Nếu chưa có:

```powershell
dotnet tool install --global dotnet-ef --version 10.0.12
```

Nếu đã cài nhưng phiên bản cũ:

```powershell
dotnet tool update --global dotnet-ef --version 10.0.12
```

Kiểm tra lại:

```powershell
dotnet ef --version
```

Kết quả nên tương ứng với EF Core runtime của project.

---

# 🗄️ 6. Cài và kiểm tra SQL Server

Project sử dụng:

```text
Microsoft SQL Server
```

Bạn có thể sử dụng:

* SQL Server Developer
* SQL Server Express
* SQL Server LocalDB

Có thể sử dụng SQL Server Management Studio (SSMS) để quản lý database.

Kiểm tra SQL Server đang chạy trước khi migration.

---

# ⚙️ 7. Cấu hình Database

Mở:

```text
backend/appsettings.json
```

Cấu hình:

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Server=localhost;Database=HospitalDB;Trusted_Connection=True;TrustServerCertificate=True;"
  },

  "Logging": {
    "LogLevel": {
      "Default": "Information",
      "Microsoft.AspNetCore": "Warning"
    }
  },

  "AllowedHosts": "*"
}
```

## Nếu SQL Server sử dụng SQLEXPRESS

Thay bằng:

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Server=localhost\\SQLEXPRESS;Database=HospitalDB;Trusted_Connection=True;TrustServerCertificate=True;"
  }
}
```

## Nếu sử dụng LocalDB

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Server=(localdb)\\MSSQLLocalDB;Database=HospitalDB;Trusted_Connection=True;TrustServerCertificate=True;"
  }
}
```

> Không commit username/password database thật lên GitHub.

---

# 🔌 8. Cấu hình HospitalDbContext

File:

```text
Data/HospitalDbContext.cs
```

DbContext quản lý các bảng dữ liệu của hệ thống.

```text
Users
Roles
UserRoles
Patients
Doctors
Departments
Services
DoctorSchedules
AppointmentSlots
Appointments
MedicalRecords
Diagnoses
Medicines
Prescriptions
PrescriptionItems
LabResults
ImagingResults
News
HealthArticles
Notifications
Encounters
EncounterQrTokens
EncounterAccessLogs
Invoices
InvoiceItems
Payments
Refunds
```

Lịch bác sĩ được đăng ký theo thứ trong tuần. `DurationMinutes` quy định độ dài
mỗi lượt khám; sau khi lịch được duyệt, hệ thống tự sinh slot trong 30 ngày tới.
`MaxPatients` giới hạn số slot/bệnh nhân được tạo cho mỗi ngày làm việc, và mỗi
slot tự sinh nhận một bệnh nhân. Các slot đã đặt được giữ nguyên khi lịch thay
đổi hoặc bị hủy.

Ngoài luồng chọn bác sĩ trực tiếp, bệnh nhân có thể chọn khoa, dịch vụ (không bắt
buộc), ngày và giờ tại `/appointments/book-by-department`. Backend tự chọn bác sĩ
còn slot phù hợp trong khoa, ưu tiên bác sĩ có ít lịch hẹn hơn trong ngày.
`GET /api/Appointments/auto-available-slots` chỉ trả giờ và số lượt còn trống;
`POST /api/Appointments/auto` thực hiện phân công và tạo lịch.

### Chỉ định và kết quả cận lâm sàng

Bác sĩ tạo chỉ định cho Encounter đang mở bằng `POST /api/service-orders` với
các item có loại `Lab` hoặc `Imaging`. ADMIN xem toàn bộ hàng đợi; bác sĩ chỉ xem
và xử lý các chỉ định do mình tạo tại
`GET /api/service-orders/queue?type=Lab|Imaging`. Bác sĩ có thể bắt đầu/hủy item
và nhập kết quả qua `POST /api/service-orders/items/{itemId}/lab-result` hoặc
`POST /api/service-orders/items/{itemId}/imaging-result`. Kết quả được liên kết
duy nhất với ServiceOrderItem; không tạo, sửa hay xóa kết quả trực tiếp qua
`/api/LabResults` hoặc `/api/ImagingResults`.

Đọc kết quả yêu cầu đăng nhập: bệnh nhân chỉ xem kết quả của mình, bác sĩ chỉ
xem kết quả thuộc hồ sơ/chỉ định của mình, còn ADMIN có thể xem toàn bộ.
`GET /api/service-orders/encounters/{encounterId}` áp dụng cùng kiểm tra quyền
cho bệnh nhân, bác sĩ phụ trách và ADMIN.

### Tin tức và bài viết sức khỏe

`GET /api/News/published` và `GET /api/HealthArticles/published` là endpoint công
khai. Danh sách đầy đủ, tạo, sửa và xóa yêu cầu role `ADMIN`; người tạo được lấy
từ JWT, không nhận `AuthorId` từ request. Bản nháp chỉ hiển thị trong danh sách
quản trị và không thể đọc bằng endpoint công khai.

Seeder tạo 25 lịch mẫu ngày thường cho năm tài khoản bác sĩ mẫu. Các lịch này
được thêm idempotent khi ứng dụng khởi động; slot thử nghiệm được sinh tự động
trong cửa sổ 30 ngày khi tra cứu giờ trống.

## Thu ngân và hóa đơn

Tài khoản có role `CASHIER` truy cập `/cashier`; quản trị viên truy cập chức năng
này tại `/admin/payments`. Role được cấp qua màn hình quản lý người dùng.

Các API hóa đơn yêu cầu JWT của `CASHIER` hoặc `ADMIN`:

* `GET /api/invoices/billable-encounters`: Encounter chưa có hóa đơn, có phí dịch vụ hoặc thuốc đã cấp.
* `POST /api/invoices` với `{ "encounterId": 123 }`: tạo hóa đơn; phí được chụp từ dịch vụ đã đặt và các thuốc đã cấp phát hoàn tất.
* `GET /api/invoices` và `GET /api/invoices/{invoiceId}`: danh sách và chi tiết hóa đơn.
* `POST /api/invoices/{invoiceId}/payments`: ghi nhận thanh toán (`CASH`, `CARD`, `BANK_TRANSFER`); bắt buộc gửi `idempotencyKey`.
* `POST /api/invoices/payments/{paymentId}/refunds`: hoàn một phần/toàn phần; bắt buộc gửi `amount`, `reason`, `idempotencyKey`.

Mỗi Encounter chỉ có một hóa đơn. Hóa đơn, giao dịch và hoàn tiền được lưu riêng
để giữ lịch sử; thanh toán/hoàn tiền được kiểm tra số dư trong transaction.

Seeder tạo sẵn dữ liệu thanh toán có thể dùng để kiểm thử:

* Thu ngân: `cashier.demo` / `123456`
* Bệnh nhân: `patient.demo` / `123456`
* Hóa đơn `INV-DEMO-UNPAID-001` ở trạng thái chưa thanh toán, gắn với một Encounter và dịch vụ khám mẫu.

Đăng ký DbContext trong:

```text
Program.cs
```

Ví dụ:

```csharp
using backend.Data;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDbContext<HospitalDbContext>(options =>
    options.UseSqlServer(
        builder.Configuration.GetConnectionString("DefaultConnection")
    ));

builder.Services.AddControllers();

builder.Services.AddEndpointsApi
```


---

# 🔧 Cấu hình bắt buộc

`Jwt:Key` không còn nằm trong `appsettings.json`. Đặt bằng user-secrets (môi trường dev):

```powershell
cd backend
dotnet user-secrets set "Jwt:Key" "<chuỗi bí mật tối thiểu 16 ký tự>"
```

Khi deploy, dùng biến môi trường `Jwt__Key`. Danh sách origin của frontend cấu hình tại `Cors:AllowedOrigins` (mặc định `http://localhost:5173`).

# 🧩 Các module bổ sung

| Module | Mô tả |
|---|---|
| Encounter + QR | Bệnh nhân tạo QR cho lịch hẹn, bác sĩ quét để check-in, chuyển khoa, **kết thúc lượt khám** (`POST /api/encounters/{id}/close`). |
| Xác nhận lịch | Bác sĩ/Admin xác nhận lịch `Pending → Confirmed` (`PUT /api/appointments/{id}/confirm`). |
| Service Orders | Chỉ định xét nghiệm / chẩn đoán hình ảnh và nhập kết quả. |
| Pharmacy | Hàng đợi đơn thuốc, kho theo lô (FEFO), cấp phát. Đơn thuốc bị khoá sau khi đã cấp phát. |
| Billing | Hóa đơn chỉ được lập khi lượt khám đã kết thúc và mọi đơn thuốc đã cấp phát. Bệnh nhân xem hóa đơn tại `GET /api/invoices/my`. |
| Nhân viên hỗ trợ | Role `RECEPTIONIST` (xác nhận lịch, check-in tại quầy), `NURSE` (hàng đợi, bắt đầu chỉ định), `TECHNICIAN` (nhập kết quả cận lâm sàng). Ở môi trường Development có sẵn tài khoản `receptionist.demo`, `nurse.demo`, `technician.demo` (mật khẩu `123456`). |
| Lượt khám của bệnh nhân | Trang `/patient/encounters` tổng hợp bệnh án, kết quả, đơn thuốc, hóa đơn từng lượt khám. |
| Notification | Thông báo tự động (đặt/huỷ/xác nhận lịch, duyệt lịch bác sĩ, có kết quả, cấp thuốc, hóa đơn, thanh toán) qua SignalR `/hubs/notification`. |

# 🔐 Phân quyền dữ liệu lâm sàng

- Bệnh án, chẩn đoán, đơn thuốc: ghi chỉ dành cho **bác sĩ phụ trách**; đọc dành cho bác sĩ phụ trách, chính bệnh nhân, Admin (nhà thuốc đọc được đơn thuốc).
- `GET /api/patients/{id}`: Admin, chính bệnh nhân, hoặc bác sĩ từng có lịch với bệnh nhân.
- `Medicines`: đọc cho mọi user đăng nhập, ghi cho `ADMIN`/`PHARMACIST`.

# ✅ Kiểm thử

```powershell
dotnet test backend.Tests
cd frontend; npm run build
```
