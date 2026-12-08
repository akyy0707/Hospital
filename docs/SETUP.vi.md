# Hướng dẫn cài đặt môi trường phát triển

[English](SETUP.en.md) · [Triển khai](DEPLOYMENT.vi.md) · [Luồng nghiệp vụ](WORKFLOWS.vi.md) · [README](../README.md)

Tài liệu này hướng dẫn chạy HealHub trên máy cá nhân (Windows, macOS hoặc Linux) **không dùng Docker**. Muốn chạy toàn bộ bằng Docker, xem [DEPLOYMENT.vi.md](DEPLOYMENT.vi.md#1-chạy-bằng-docker-trên-máy-cá-nhân).

## 1. Yêu cầu

| Công cụ | Phiên bản | Ghi chú |
|---|---|---|
| .NET SDK | 10.0.x | `dotnet --version` |
| Node.js | 22 LTS trở lên | `node --version` (npm đi kèm) |
| SQL Server | 2019 / 2022 (Express, Developer) hoặc LocalDB | Cần quyền tạo database |
| dotnet-ef | 10.x | Chỉ cần khi tạo migration: `dotnet tool install -g dotnet-ef` |
| Git | bất kỳ | |

Tùy chọn: `sqlcmd` và PowerShell 7 (`pwsh`) để chạy `scripts/smoke-test.ps1`. Script không chạy được trên Windows PowerShell 5.

## 2. Lấy mã nguồn

```powershell
git clone https://github.com/tuanPeo27/Hospital.git
cd Hospital
```

Cấu trúc chính:

```text
Hospital/
├── backend/            ASP.NET Core Web API (.NET 10, EF Core, SignalR)
├── backend.Tests/      xUnit test
├── frontend/           React 19 + Vite
├── docs/               Tài liệu (vi/en)
├── scripts/            smoke-test.ps1: kiểm thử end-to-end mọi vai trò
├── docker-compose.yml  SQL Server + backend + frontend
└── .github/workflows/  CI (build, test, lint, docker) và CD (GHCR + deploy)
```

## 3. Cấu hình bí mật (`.env`)

Thông tin nhạy cảm **không** nằm trong mã nguồn. Mỗi phần có file mẫu `.env.example`; file `.env` thật đã được `.gitignore` bỏ qua.

```powershell
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
```

macOS/Linux: `cp backend/.env.example backend/.env && cp frontend/.env.example frontend/.env`.

Mở `backend/.env` và sửa:

| Biến | Bắt buộc | Mô tả |
|---|---|---|
| `ConnectionStrings__DefaultConnection` | Có | Chuỗi kết nối SQL Server. Windows auth: `Server=localhost;Database=HospitalDb;Trusted_Connection=True;TrustServerCertificate=True;`. Tài khoản SQL: `Server=localhost,1433;Database=HospitalDb;User Id=sa;Password=...;TrustServerCertificate=True;` |
| `Jwt__Key` | Có | Chuỗi ngẫu nhiên **tối thiểu 32 ký tự**. Tạo: `[Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(48))` (PowerShell) hoặc `openssl rand -base64 48` |
| `Jwt__Issuer`, `Jwt__Audience`, `Jwt__ExpireMinutes` | Có | Giữ mặc định nếu không có lý do đổi |
| `Jwt__PreviousKeys__0` | Không | Chỉ dùng khi xoay khóa, xem [DEPLOYMENT.vi.md](DEPLOYMENT.vi.md#6-xoay-khóa-jwt) |
| `Cors__AllowedOrigins__0` | Có | Địa chỉ frontend, mặc định `http://localhost:5173` |
| `Sepay__*` | Không | Tài khoản nhận chuyển khoản QR. Để trống thì nút QR bị khóa, các chức năng khác vẫn chạy |
| `Seed__*` | Không | Tài khoản khởi tạo cho từng vai trò, xem mục 5 |

Quy ước tên biến: `__` (hai dấu gạch dưới) thay cho `:` của ASP.NET Core, ví dụ `Jwt__Key` tương ứng `Jwt:Key`. Biến môi trường đặt sẵn trên máy được ưu tiên hơn giá trị trong `.env`.

`frontend/.env` chỉ có `VITE_API_URL` (mặc định `http://localhost:5139/api`). Mọi biến `VITE_*` đều bị nhúng vào JavaScript gửi tới trình duyệt, **không** đặt bí mật ở đây.

## 4. Chạy backend

```powershell
cd backend
dotnet restore
dotnet run
```

Lần chạy đầu, backend tự động:

1. Áp dụng toàn bộ migration (tạo database nếu chưa có).
2. Seed danh mục khoa và dịch vụ.
3. Seed tài khoản theo `Seed__*` (nếu `Seed__Enabled=true`).

Kiểm tra:

- API: <http://localhost:5139/health> trả `{"status":"ok"}`.
- Swagger (môi trường Development): <http://localhost:5139/swagger>.

## 5. Tài khoản seed

Mỗi vai trò có một tài khoản, lấy từ `backend/.env`:

```dotenv
Seed__Enabled=true
Seed__SampleData=true           # dữ liệu demo nghiệp vụ liên kết; seed lặp lại không nhân bản
Seed__Content=true              # tin tức + bài viết sức khỏe, độc lập với Seed__Enabled
Seed__DefaultPassword=ChangeMe@123
Seed__Admin__Username=admin
Seed__Admin__Email=admin@hospital.vn
Seed__Admin__Password=...       # mật khẩu riêng (không bắt buộc)
```

| Vai trò | Khóa cấu hình | Username trong `.env.example` | Trang sau khi đăng nhập |
|---|---|---|---|
| Quản trị | `Seed__Admin__*` | `admin` | `/admin` |
| Bác sĩ | `Seed__Doctor__*` | `doctor.nguyen` | `/doctor` |
| Bệnh nhân | `Seed__Patient__*` | `patient.demo` | `/dashboard` |
| Dược sĩ | `Seed__Pharmacist__*` | `pharmacist` | `/pharmacy` |
| Thu ngân | `Seed__Cashier__*` | `cashier.demo` | `/cashier` |
| Lễ tân | `Seed__Receptionist__*` | `receptionist.demo` | `/reception` |
| Điều dưỡng | `Seed__Nurse__*` | `nurse.demo` | `/nurse` |
| Kỹ thuật viên | `Seed__Technician__*` | `technician.demo` | `/technician` |
| Kế toán trưởng | `Seed__Accountant__*` | `accountant.demo` | `/accounting` |
| Trưởng phòng nhân sự | `Seed__HrManager__*` | `hr.demo` | `/hr` |

Quy tắc:

- Mật khẩu của một tài khoản = `Seed__<Role>__Password` nếu có, ngược lại `Seed__DefaultPassword` (tối thiểu 6 ký tự).
- Xóa dòng `Seed__<Role>__Username` để bỏ qua vai trò đó.
- Tài khoản **đã tồn tại không bị đổi mật khẩu**; seeder chỉ bổ sung vai trò và hồ sơ còn thiếu. Muốn đặt lại mật khẩu, xóa tài khoản hoặc đổi trong trang quản trị.

## 6. Chạy frontend

```powershell
cd frontend
npm ci
npm run dev
```

Mở <http://localhost:5173> và đăng nhập bằng một tài khoản ở mục 5.

## 7. Kiểm tra

```powershell
# Unit test backend
dotnet test backend.Tests

# Lint + build frontend
cd frontend
npm run lint
npm run build
```

Kiểm thử end-to-end toàn bộ luồng (đặt lịch, khám, xét nghiệm, kê đơn, thu ngân, nhà thuốc, kế toán, nhân sự) trên một database tạm, tự xóa sau khi chạy:

```powershell
pwsh scripts/smoke-test.ps1
```

Script cần SQL Server cục bộ với Windows authentication, `sqlcmd` và `Seed__Enabled=true`. Kết quả cuối có dạng `42 OK, 0 FAIL`.

## 8. Migration database

```powershell
cd backend
dotnet ef migrations add TenMigration     # tạo migration sau khi sửa Model/DbContext
dotnet ef database update                 # áp dụng thủ công (backend cũng tự áp dụng khi khởi động)
dotnet ef migrations has-pending-model-changes
```

Không sửa hay xóa migration đã được áp dụng ở môi trường khác. Khi viết SQL thủ công trong migration, không tham chiếu cột có thể chưa tồn tại ngoài `EXEC(...)`, vì SQL Server kiểm tra tên cột lúc biên dịch.

## 9. Lỗi thường gặp

| Hiện tượng | Nguyên nhân / cách xử lý |
|---|---|
| `Chưa cấu hình ConnectionStrings__DefaultConnection` | Chưa có `backend/.env`. Chép từ `.env.example` |
| `Jwt__Key phải có ít nhất 32 ký tự` | Tạo khóa mới theo mục 3 |
| `Thiếu mật khẩu seed cho ...` | Đặt `Seed__DefaultPassword` hoặc `Seed__<Role>__Password` |
| `A network-related or instance-specific error` | SQL Server chưa chạy, sai tên server, hoặc chưa bật TCP/IP |
| Frontend báo lỗi CORS | `Cors__AllowedOrigins__0` khác địa chỉ frontend đang mở |
| Đăng nhập xong bị đẩy về `/login` | Token hết hạn hoặc `Jwt__Key` vừa đổi. Đăng nhập lại |
| Nút "Chuyển khoản QR" bị khóa | Chưa điền `Sepay__BankCode` và `Sepay__AccountNumber` |
| `The process cannot access the file ... backend.exe` khi build | Backend đang chạy. Dừng `dotnet run` trước khi build lại |
