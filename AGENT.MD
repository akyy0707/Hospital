# agent.md – Hướng dẫn cho AI agent làm việc với HealHub / Hospital

## 1. Tổng quan
Hệ thống quản lý bệnh viện: đặt lịch khám, khám bệnh theo lượt (encounter) có QR check-in, chỉ định dịch vụ cận lâm sàng, kê đơn, cấp phát thuốc, thanh toán, thông báo realtime, nội dung (tin tức, bài sức khỏe).

| Phần | Công nghệ |
|---|---|
| Backend `backend/` | ASP.NET Core Web API (.NET 10), EF Core 10 Code First, SQL Server, JWT, SignalR (`/hubs/notification`) |
| Frontend `frontend/` | React + Vite, react-router, axios (`src/services/api.js`), `VITE_API_URL=http://localhost:5139/api` |
| CORS | Chỉ cho phép `http://localhost:5173` |

Chạy: `cd backend; dotnet ef database update; dotnet run` và `cd frontend; npm i; npm run dev`. DbSeeder tạo sẵn tài khoản demo (doctor.*, pharmacist, cashier.demo, patient.demo).

## 2. Cấu trúc & quy ước
- Backend: `Models/` → `DTOs/` → `Services/` (nghiệp vụ) → `Controllers/` (mỏng). Service đăng ký DI trong `Program.cs`. Mọi thay đổi schema phải tạo migration mới, không sửa migration cũ.
- Một số service trả `(bool Success, string? Error, T? Data)`, số khác ném `InvalidOperationException`/`KeyNotFoundException`. Giữ theo kiểu của module đang sửa.
- Trạng thái là chuỗi, không phải enum. Giá trị hiện dùng:
  - Appointment: `Pending, Confirmed, CheckedIn, Cancelled, Completed`
  - AppointmentSlot: `Available, Full`
  - DoctorSchedule: `Pending, Approved, Rejected, Cancelled, Unavailable`
  - Encounter: `Open, Closed` (check-in ghi bằng `CheckedInAt`; kết thúc ghi `ClosedAt`)
  - ServiceOrder/Item: `Pending, InProgress, Completed, Cancelled`
  - Dispensation: `Draft, Completed`
  - Invoice: `Unpaid, ...` (cập nhật bởi `UpdateInvoiceStatus`); giao dịch: `Succeeded, Failed, ...`
- Role (claim `ClaimTypes.Role`, viết HOA): `ADMIN, DOCTOR, PATIENT, PHARMACIST, CASHIER, RECEPTIONIST, NURSE, TECHNICIAN`. Role nằm trong `HasData` của `HospitalDbContext`, thêm role mới cần migration.
- JWT được kiểm tra lại với DB ở mỗi request (`OnTokenValidated`): user bị khóa hoặc đổi role thì token mất hiệu lực.
- Frontend: route bảo vệ bằng `RequireRole` trong `App.jsx`; gọi API qua `src/services/*`. Lưu ý `medicalModuleService.js` dùng `request()` riêng, không dùng axios `api`.

## 3. Các luồng nghiệp vụ
1. **Tài khoản**: register / login / forgot / reset password (`AuthController`); admin quản lý user và role (`UserController`).
2. **Danh mục & lịch bác sĩ**: Admin tạo Department, Doctor, Service. Bác sĩ gửi `DoctorSchedule` (Pending) → Admin approve/reject → `AppointmentSlotGenerationService` sinh slot.
3. **Đặt lịch**: bệnh nhân xem slot (`available-slots`, `auto-available-slots`), đặt thường hoặc tự động (`POST /appointments`, `/auto`), huỷ (`PUT /{id}/cancel`, trả slot về `Available`). Bác sĩ/Admin xác nhận `PUT /{id}/confirm` (`Pending → Confirmed`).
4. **Check-in QR**: bệnh nhân `POST /encounters/appointments/{id}/qr` (tạo Encounter `Open`, token 24h, lưu hash) → bác sĩ quét `POST /encounters/qr/resolve` → Appointment `CheckedIn`, ghi `EncounterAccessLog`.
5. **Khám**: bác sĩ mở encounter, ghi MedicalRecord, Diagnosis, chuyển khoa (`/encounters/{id}/referrals`). **Kết thúc** bằng `POST /encounters/{id}/close`: yêu cầu có bệnh án và không còn chỉ định chờ; encounter `Closed`, appointment `Completed`, bệnh án `Signed`.
6. **Cận lâm sàng**: bác sĩ tạo `ServiceOrder` → hàng đợi `/service-orders/queue` → start → nhập kết quả lab/imaging (`items/{id}/lab-result|imaging-result`).
7. **Đơn thuốc**: `Prescriptions` (kèm item) gắn MedicalRecord/Encounter.
8. **Nhà thuốc**: hàng đợi `/pharmacist/prescriptions`, lô thuốc FEFO, nhập kho, điều chỉnh kho, cấp phát (`dispensations`) → trừ kho + `StockTransaction`.
9. **Thanh toán**: Cashier xem `billable-encounters` (encounter `Closed`, mọi đơn thuốc đã cấp phát, chưa có invoice); bệnh nhân xem `GET /invoices/my` → tạo invoice (phí dịch vụ + thuốc) → payment / refund có ledger `PaymentTransaction`, chống trùng giao dịch.
10. **Thông báo**: `NotificationService` lưu DB và đẩy qua SignalR.
11. **Nhân viên hỗ trợ**: Lễ tân (`/reception`) xem lịch theo ngày, xác nhận, check-in tại quầy (`POST /encounters/appointments/{id}/check-in`). Điều dưỡng (`/nurse`) xem hàng đợi toàn viện (`GET /encounters/queue`) và bắt đầu chỉ định. Kỹ thuật viên (`/technician`) thực hiện chỉ định và nhập kết quả xét nghiệm/CĐHA. Bác sĩ chỉ thao tác chỉ định của mình; admin, điều dưỡng, kỹ thuật viên không bị giới hạn theo bác sĩ.
12. **Bệnh nhân xem lượt khám**: `GET /patients/me/encounters` và `/{id}` gộp bệnh án, chẩn đoán, kết quả CLS, đơn thuốc kèm trạng thái cấp phát, hóa đơn (trang `/patient/encounters`).
13. **Nội dung**: News, HealthArticles (public đọc, admin quản lý).

## 4. Quy tắc cho agent
- Không commit secret. `Jwt:Key` đặt qua user-secrets / biến môi trường `Jwt__Key`.
- Dữ liệu lâm sàng dùng `ClinicalAccessService` để kiểm tra quyền sở hữu; thông báo tự động dùng `NotificationExtensions.TryNotify*Async` (không làm hỏng nghiệp vụ khi lỗi).
- Mọi endpoint mới phải có `[Authorize(Roles=...)]` rõ ràng và kiểm tra quyền sở hữu dữ liệu (bệnh nhân chỉ thấy dữ liệu của mình, bác sĩ chỉ thấy encounter của mình).
- Không sửa/xoá migration đã có; không `database drop` khi chưa được yêu cầu.
- Hai migration `20261125020251_AddServiceOrdersAndResultLinks` và `20261128131912_BillingTransactionLedgerAndInvoiceSources` đến từ hai nhánh khác nhau và cùng định nghĩa bảng `ServiceOrderItems` (dạng mới và dạng cũ). Cả hai đã được sửa để chạy được theo mọi thứ tự: phần SQL chạm vào cột kiểu cũ nằm trong `EXEC` có điều kiện `COL_LENGTH(..., 'EncounterId')`, và bảng dạng cũ chỉ được tạo khi chưa có bảng. Đã kiểm tra trên database mới và database có bảng dạng cũ. Khi viết migration SQL thủ công, không tham chiếu cột có thể chưa tồn tại ngoài `EXEC`, vì SQL Server kiểm tra tên cột lúc biên dịch batch.
- Thay đổi API thì cập nhật luôn `frontend/src/services/*`.
- Sau khi sửa: `dotnet build` và `dotnet test backend.Tests` (backend), `npm run build` (frontend). `npm run lint`.

## 5. Tình trạng các thiếu sót

> File kế hoạch HealHub (.docx) chưa đọc được nên danh sách này dựa trên đối chiếu với code, không phải theo kế hoạch.

### Đã xử lý
| # | Nội dung | Cách xử lý |
|---|---|---|
| 1 | `MedicinesController` công khai | `[Authorize]`; ghi chỉ `ADMIN,PHARMACIST` |
| 2 | MedicalRecords / Diagnoses / Prescriptions không phân quyền | Role + `ClinicalAccessService` (bác sĩ phụ trách ghi; bác sĩ phụ trách, bệnh nhân chủ sở hữu, admin đọc) |
| 3 | Lab/Imaging cho PATIENT ghi | Đã kiểm tra lại: POST/PUT/DELETE trả `409` cố định, không ghi được. Kết quả chỉ nhập qua `service-orders`. Không cần sửa |
| 4 | `GET patients/{id}` đọc tuỳ ý | Giới hạn admin / chính chủ / bác sĩ có lịch. `GET appointments/{id}` đã giới hạn theo chủ lịch từ trước |
| 5 | `Jwt:Key` trong `appsettings.json` | Chuyển sang user-secrets; thiếu key thì app báo lỗi khi khởi động |
| 6 | CORS đăng ký hai lần | Gộp một chỗ, đọc từ `Cors:AllowedOrigins` |
| 7 | Không đóng được encounter | `POST /encounters/{id}/close` + nút trên `DoctorEncounterPage` |
| 8 | Không có xác nhận lịch | `PUT /appointments/{id}/confirm` + nút trên `DoctorAppointmentsPage` |
| 9 | Thông báo chỉ do admin | Tự động: đặt/huỷ/xác nhận lịch, duyệt/từ chối lịch bác sĩ, có kết quả CLS, cấp thuốc, hoá đơn, thanh toán, kết thúc khám |
| 10 | Bệnh nhân không xem hoá đơn | `GET /invoices/my` + trang `/patient/invoices` + link trên Header |
| 13 | Sửa đơn sau khi cấp phát | Thêm/sửa/xoá item bị chặn khi đã có dispensation (không cần migration) |
| 16 | File frontend rỗng | Đã xoá 5 component rỗng và `frontend/App.css` (không có import) |
| 7b | Sửa bệnh án sau khi kết thúc | `PUT /medicalrecords/{id}` trả 400 khi bệnh án đã `Signed` |
| 18 | Hai kiểu gọi API | `medicalModuleService.request()` nay dùng axios `api.js` (token, 401 xử lý một chỗ); `api.js` đọc `VITE_API_URL`. Còn `fetch` trực tiếp ở `authService`, `contentService`, `NotificationContext`, `LabResults`, `ImagingResults` |
| 18b | `/medical-record`, `/medicine-management` không phân role | `RequireRole` nhận danh sách role: `DOCTOR,ADMIN` và `ADMIN,PHARMACIST` |
| 17 | UI QR bệnh nhân | Đã có sẵn trong `AppointmentDetailPage` (`QRCodeSVG`) |
| 19 | Không có test/CI | `backend.Tests` (5 test phân quyền và khoá đơn thuốc) + `.github/workflows/ci.yml` |
| 21 | README cũ | Thêm cấu hình, module mới, phân quyền, kiểm thử |
| 14 | Bệnh án chi tiết theo lượt khám cho bệnh nhân | `PatientEncounterService`, `GET /patients/me/encounters[/{id}]`, trang `/patient/encounters[/:id]` |
| 15 | Thêm role lễ tân, điều dưỡng, kỹ thuật viên | Migration `AddStaffRoles`, API và trang riêng cho từng role; tài khoản demo `receptionist.demo`, `nurse.demo`, `technician.demo` (mật khẩu `123456`) chỉ được seed khi chạy môi trường Development |
| 20 | Migration trùng tên | Xoá 6 migration rỗng (`Hospital`, `InitialCreate`, `AddDateOfBirthAndUpdatedAtToUsers`, `AddUserDateOfBirthAndUpdatedAt`, `AddDateOfBirthAndUpdatedAt`, `SeedRoles`). Database đã áp dụng chúng chỉ còn dòng thừa trong `__EFMigrationsHistory`, EF bỏ qua. `dotnet ef migrations has-pending-model-changes` báo không đổi |
| 23 | 25 lỗi ESLint | `npm run lint` sạch (0 lỗi, 0 cảnh báo): form dùng cách đặt lại state khi prop đổi, loader chuyển sang `useCallback`, bỏ import thừa |
| 22 | Uploads bị commit | Thêm `backend/wwwroot/uploads/` vào `.gitignore`; giới hạn loại/kích thước file đã có sẵn |

Hoá đơn nay chỉ lập được khi encounter `Closed` và mọi đơn thuốc đã cấp phát.

### Chưa xử lý (cần quyết định hoặc thay đổi lớn)
- **11 Thanh toán online**: cần tài khoản cổng thanh toán (VNPay/MoMo) và webhook.
- **12 Phí cận lâm sàng trong hoá đơn**: `ServiceOrderItem` không có giá hay `ServiceId`. Cần thêm bảng giá/cột `Price` (migration) rồi mới tính vào hoá đơn.
- Ảnh avatar cũ vẫn đang được git theo dõi; muốn bỏ hẳn thì chạy `git rm --cached backend/wwwroot/uploads/avatars/*`.
- Bệnh án đã `Signed` vẫn sửa được qua `PUT /medicalrecords/{id}`; chưa chặn.