# 🏥 Hospital Management System

Hệ thống quản lý bệnh viện được xây dựng theo mô hình **ASP.NET Core Web API + Entity Framework Core + SQL Server**, phục vụ quản lý bệnh nhân, bác sĩ, khoa, lịch khám, đặt lịch hẹn, hồ sơ bệnh án, đơn thuốc, kết quả xét nghiệm và các nội dung thông tin bệnh viện.

🌐 Tiếng Việt | [English](README.en.md)

## 📚 Tài liệu

| Tài liệu | Nội dung |
|---|---|
| [docs/SETUP.vi.md](docs/SETUP.vi.md) | Cài đặt môi trường phát triển chi tiết (SQL Server, .env, migration, chạy backend/frontend) |
| [docs/DEPLOYMENT.vi.md](docs/DEPLOYMENT.vi.md) | Docker Compose, CI/CD GitHub Actions, triển khai lên máy chủ |
| [docs/WORKFLOWS.vi.md](docs/WORKFLOWS.vi.md) | Các luồng nghiệp vụ theo vai trò và cách kiểm thử |

## ⚡ Chạy nhanh

**Bằng Docker** (cần Docker Desktop):

```powershell
Copy-Item .env.example .env   # điền MSSQL_SA_PASSWORD, Jwt__Key, Seed__*...
docker compose up -d --build
# Mở http://localhost:8080
```

**Chạy trực tiếp** (cần .NET 10 SDK, Node 22, SQL Server):

```powershell
Copy-Item backend\.env.example backend\.env    # điền connection string, Jwt__Key, Seed__*
Copy-Item frontend\.env.example frontend\.env
cd backend; dotnet ef database update; dotnet run
# terminal khác
cd frontend; npm ci; npm run dev
```

## 👤 Tài khoản seed

Khi `Seed__Enabled=true`, backend tạo **mỗi vai trò một tài khoản** theo các biến `Seed__<Role>__Username/Email/FullName/Password` trong `.env` (Admin, Doctor, Patient, Pharmacist, Cashier, Receptionist, Nurse, Technician, Accountant, HrManager). Role nào không đặt `Password` riêng sẽ dùng `Seed__DefaultPassword`. Để trống `Username` để bỏ qua role đó.

- Tài khoản đã tồn tại **giữ nguyên mật khẩu**; seeder chỉ bổ sung role và hồ sơ còn thiếu.
- `Seed__SampleData=true` thêm 4 bác sĩ mẫu, lịch làm việc, thuốc mẫu có lô tồn kho và hóa đơn `INV-DEMO-UNPAID-001`.
- `Seed__Content=true` tự thêm 8 tin tức (1 bản nháp) và 8 bài viết sức khỏe khi backend khởi động/deploy, kể cả khi `Seed__Enabled=false`. Chỉ thêm bài có slug chưa tồn tại; nội dung mẫu đã xóa sẽ được thêm lại ở lần khởi động sau.
- Production: đổi toàn bộ mật khẩu seed, sau lần chạy đầu đặt `Seed__Enabled=false`.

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
.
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

Khi `Seed__SampleData=true`, seeder tạo lịch mẫu ngày thường cho các tài khoản bác sĩ seed. Các lịch này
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

* Thu ngân: `Seed__Cashier__Username` (mặc định `cashier.demo`)
* Bệnh nhân: `Seed__Patient__Username` (mặc định `patient.demo`)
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

# 🔧 Cấu hình bắt buộc (.env)

Thông tin nhạy cảm (connection string, JWT key, tài khoản và API key SePay) nằm trong file `.env`, **không commit lên GitHub**. Repo chỉ chứa file mẫu `.env.example`.

```powershell
# Backend
Copy-Item backend\.env.example backend\.env
# Frontend
Copy-Item frontend\.env.example frontend\.env
```

Mở `backend/.env` và điền giá trị thật. Khóa dùng `__` thay cho `:` theo quy ước ASP.NET Core:

| Biến | Ý nghĩa |
|---|---|
| `ConnectionStrings__DefaultConnection` | Chuỗi kết nối SQL Server |
| `Jwt__Key` | Chuỗi ngẫu nhiên tối thiểu 32 ký tự. Tạo: `[Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(48))` |
| `Jwt__Issuer`, `Jwt__Audience`, `Jwt__ExpireMinutes` | Thông số token |
| `Cors__AllowedOrigins__0` | Địa chỉ frontend được gọi API |
| `Sepay__BankCode`, `Sepay__AccountNumber`, `Sepay__AccountName` | Tài khoản nhận chuyển khoản |
| `Sepay__WebhookApiKey` | API key của webhook SePay |
| `Seed__*` | Tài khoản seed cho từng vai trò (xem mục **Tài khoản seed**) |

Backend tự nạp `backend/.env` khi khởi động (`DotEnv.cs`). Biến môi trường đặt sẵn trên máy chủ hoặc CI được ưu tiên hơn giá trị trong `.env`, nên khi deploy chỉ cần khai báo biến môi trường cùng tên.

`frontend/.env` chỉ chứa `VITE_API_URL`. Mọi biến `VITE_*` đều bị nhúng vào bundle gửi tới trình duyệt, nên **không** đặt bí mật ở frontend.
# 🧩 Các module bổ sung

| Module | Mô tả |
|---|---|
| Encounter + QR | Bệnh nhân tạo QR cho lịch hẹn, bác sĩ quét để check-in, chuyển khoa, **kết thúc lượt khám** (`POST /api/encounters/{id}/close`). |
| Xác nhận lịch | Bác sĩ/Admin xác nhận lịch `Pending → Confirmed` (`PUT /api/appointments/{id}/confirm`). |
| Service Orders | Chỉ định xét nghiệm / chẩn đoán hình ảnh và nhập kết quả. |
| Pharmacy | Hàng đợi đơn thuốc, kho theo lô (FEFO), cấp phát. Đơn thuốc bị khoá sau khi đã cấp phát. |
| Billing | Hóa đơn chỉ được lập khi lượt khám đã kết thúc và mọi đơn thuốc đã cấp phát. Bệnh nhân xem hóa đơn tại `GET /api/invoices/my`. |
| Nhân viên hỗ trợ | Role `RECEPTIONIST` (xác nhận lịch, check-in tại quầy), `NURSE` (hàng đợi, bắt đầu chỉ định), `TECHNICIAN` (nhập kết quả cận lâm sàng). Tài khoản seed cấu hình qua `Seed__Receptionist__*`, `Seed__Nurse__*`, `Seed__Technician__*`. |
| Lượt khám của bệnh nhân | Trang `/patient/encounters` tổng hợp bệnh án, kết quả, đơn thuốc, hóa đơn từng lượt khám. |
| Notification | Thông báo tự động (đặt/huỷ/xác nhận lịch, duyệt lịch bác sĩ, có kết quả, cấp thuốc, hóa đơn, thanh toán) qua SignalR `/hubs/notification`. |

# 🔐 Phân quyền dữ liệu lâm sàng

- Bệnh án, chẩn đoán, đơn thuốc: ghi chỉ dành cho **bác sĩ phụ trách**; đọc dành cho bác sĩ phụ trách, chính bệnh nhân, Admin (nhà thuốc đọc được đơn thuốc).
- `GET /api/patients/{id}`: Admin, chính bệnh nhân, hoặc bác sĩ từng có lịch với bệnh nhân.
- `Medicines`: đọc cho mọi user đăng nhập, ghi cho `ADMIN`/`PHARMACIST`.

# ✅ Kiểm thử

```powershell
dotnet test backend.Tests
cd frontend; npm run lint; npm test; npm run build
# Kiểm thử luồng end-to-end trên database tạm (không đụng HospitalDb)
pwsh -File scripts\smoke-test.ps1
```


# 💳 Cấu hình thanh toán chuyển khoản SePay

1. Liên kết tài khoản ngân hàng nhận tiền trên https://my.sepay.vn.
2. Điền `Sepay__BankCode`, `Sepay__AccountNumber`, `Sepay__AccountName` trong `backend/.env`.
3. Tạo webhook trên SePay: sự kiện **Có tiền vào**, URL `https://<domain>/api/payments/sepay/webhook`, bảo mật **API Key**, rồi điền key đó vào `Sepay__WebhookApiKey`.

Khi chạy trên máy cá nhân, SePay không gọi được `localhost`; cần mở đường hầm công khai (ví dụ ngrok) tới cổng backend và dùng URL đó cho webhook. Dùng nút **Gửi thử** trên SePay để kiểm tra.

# 🔄 Quy trình khám và thanh toán

1. Bệnh nhân đặt lịch → check-in (QR hoặc tại quầy lễ tân) → bác sĩ khám, chỉ định, kê đơn → bác sĩ **kết thúc lượt khám**.
2. Bệnh nhân mở mục **Hóa đơn**, đưa **mã thanh toán** cho thu ngân quét. Hóa đơn gồm phí dịch vụ và thuốc theo đơn (ca không kê đơn chỉ có phí dịch vụ).
3. Bệnh nhân trả **tiền mặt** hoặc **chuyển khoản QR** (SePay tự xác nhận).
4. Sau khi thanh toán đủ, mục **Hóa đơn** của bệnh nhân hiện **QR nhận thuốc** (`HEALHUB-RX:<mã>`). Bệnh nhân xuống **nhà thuốc**, dược sĩ quét QR (`GET /api/pharmacist/pickup?code=`) để mở đúng đơn và cấp thuốc. Nhà thuốc không cấp được đơn chưa thanh toán. Nếu nhà thuốc cấp thiếu (ví dụ hết thuốc), thu ngân hoàn phần chênh lệch.

# 👥 Vai trò trưởng phòng

| Vai trò | Trang | Quyền |
|---|---|---|
| `ACCOUNTANT` – Kế toán trưởng | `/accounting` | Xem hóa đơn và báo cáo doanh thu theo kỳ (thu, hoàn, doanh thu thuần, công nợ, theo hình thức và theo ngày). Không thu tiền. |
| `HR_MANAGER` – Trưởng phòng nhân sự | `/hr` | Tạo, khóa/mở, đổi vai trò tài khoản lễ tân, điều dưỡng, kỹ thuật viên, dược sĩ, thu ngân, kế toán. Không thao tác được tài khoản admin, bác sĩ, bệnh nhân. |

Tài khoản seed cấu hình qua `Seed__Accountant__*` và `Seed__HrManager__*` trong `.env`.

# 🔑 Xoay khóa JWT

Backend ký token bằng `Jwt__Key` và vẫn chấp nhận token ký bằng các khóa trong `Jwt__PreviousKeys__0`, `__1`... Mỗi token mang `kid` (16 ký tự đầu SHA-256 của khóa, không lộ khóa) để chọn đúng khóa khi xác thực. Khóa phải dài tối thiểu 32 ký tự, nếu không backend dừng ngay khi khởi động.

**Xoay định kỳ (không đăng xuất người dùng):**

1. Tạo khóa mới: `[Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(48))`.
2. Trong `backend/.env`: chép giá trị `Jwt__Key` hiện tại sang `Jwt__PreviousKeys__0`, rồi đặt khóa mới vào `Jwt__Key`.
3. Khởi động lại backend. Người đang đăng nhập không bị ảnh hưởng; token mới ký bằng khóa mới.
4. Sau ít nhất `Jwt__ExpireMinutes` phút (mặc định 60), xóa `Jwt__PreviousKeys__0` và khởi động lại.

**Khi khóa bị lộ:** chỉ thay `Jwt__Key` bằng khóa mới, **không** đưa khóa cũ vào `PreviousKeys`. Mọi token cũ mất hiệu lực ngay và người dùng phải đăng nhập lại.

# 📱 Thanh toán bằng mã QR

- Bấm **Chuyển khoản QR** (thu ngân hoặc bệnh nhân) là hệ thống tạo mã ngay theo số tiền còn phải thu. Nút **Tạo lại mã QR** dùng khi số tiền thay đổi (ví dụ sau khi trả một phần).
- Nút QR bị khóa nếu chưa khai báo `Sepay__BankCode` và `Sepay__AccountNumber` (`GET /api/payments/config` cho biết trạng thái).
- Có `Sepay__WebhookApiKey`: hóa đơn tự chuyển sang "Đã thanh toán" khi tiền về. Chưa có (hoặc webhook gặp sự cố): thu ngân kiểm tra tài khoản ngân hàng rồi bấm **Đã nhận tiền (xác nhận thủ công)**.
- Không cần khai báo URL webhook trong ứng dụng: URL `https://<domain>/api/payments/sepay/webhook` được nhập trên trang quản trị SePay.

# 🛡️ Phân quyền theo quyền (permission)

- Quyền được khai báo trong `backend/Authorization/Permissions.cs`, gồm khoảng 30 quyền chia theo nhóm. Endpoint dùng `[HasPermission(Permissions.X)]` thay cho `[Authorize(Roles=...)]`.
- Admin vào **Quản trị → Phân quyền** (`/admin/roles`) để tạo vai trò mới (ví dụ `HEAD_NURSE`), tick quyền cho từng vai trò và đánh dấu "Phòng nhân sự được gán". Đổi quyền có hiệu lực từ request kế tiếp, người dùng không phải đăng nhập lại.
- `ADMIN` có cố định mọi quyền quản trị (người dùng, vai trò, nhân sự, lương, thu/chi, tin tức...). Admin chỉ xem dữ liệu lâm sàng, không ghi bệnh án hay kê đơn thay bác sĩ.
- Các vai trò có sẵn được khởi tạo quyền mặc định đúng như phạm vi trước đây (chỉ ghi lần đầu).
- Vai trò do phòng nhân sự quản lý không được có quyền `users.manage` hoặc `roles.manage`.

# 💼 Nhân sự và kế toán

- **Nhân sự** (`/hr`): tab Nhân viên (tạo, khóa, đổi vai trò), Hồ sơ lương (lương cơ bản, phụ cấp) và Bảng lương tháng (Nháp → Đã duyệt → Đã chi). Công thức: thực lĩnh = lương cơ bản × ngày công / ngày công chuẩn + phụ cấp + thưởng − khấu trừ.
- **Kế toán** (`/accounting`): tab Thu/chi (thu thuần, chi lương đã chi, chi nhập thuốc = số lượng nhập × giá nhập lô, chi khác, lãi/lỗ theo tháng), Hóa đơn và doanh thu, Khoản chi (điện nước, vật tư...).
- API: `/api/roles`, `/api/payroll/*`, `/api/expenses`, `/api/reports/finance`. Migration: `AddPermissionsPayrollExpenses`.