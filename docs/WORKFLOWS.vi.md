# Luồng nghiệp vụ theo vai trò

[English](WORKFLOWS.en.md) · [Cài đặt](SETUP.vi.md) · [Triển khai](DEPLOYMENT.vi.md) · [README](../README.md)

## Tổng quan một lượt khám

```text
Bệnh nhân đặt lịch ──> Lễ tân/Bác sĩ xác nhận ──> Check-in (QR hoặc tại quầy)
   ──> Bác sĩ khám: bệnh án, chẩn đoán, chỉ định xét nghiệm / CĐHA, chuyển khoa
   ──> Kỹ thuật viên nhập kết quả ──> Bác sĩ kê đơn ──> Bác sĩ KẾT THÚC lượt khám
   ──> Bệnh nhân đưa mã thanh toán ──> Thu ngân lập hóa đơn, thu tiền mặt / QR SePay
   ──> Nhà thuốc cấp thuốc (chỉ khi đã thanh toán) ──> Bệnh nhân xem lại toàn bộ lượt khám
```

Trạng thái chính:

| Đối tượng | Trạng thái |
|---|---|
| Lịch hẹn | `Pending` → `Confirmed` → `CheckedIn` → `Completed` (hoặc `Cancelled`) |
| Lượt khám | `Open` → `Closed` |
| Bệnh án | `Draft` → `Signed` (khi kết thúc lượt khám; không sửa được nữa) |
| Chỉ định | `Pending` → `InProgress` → `Completed` (hoặc `Cancelled`) |
| Hóa đơn | `Unpaid` → `PartiallyPaid` → `Paid` (`PartiallyRefunded`, `Refunded` khi hoàn tiền) |

## Bệnh nhân (`PATIENT`)

1. **Đặt lịch**: menu *Đặt lịch*. Chọn bác sĩ và dịch vụ, hoặc chọn theo khoa để hệ thống tự phân bác sĩ. Hệ thống chặn lịch ở thời điểm đã qua và lịch trùng giờ của bác sĩ.
2. **Lịch hẹn của tôi**: xem, hủy lịch chưa diễn ra. Khi lịch được xác nhận, bệnh nhân nhận thông báo.
3. **Check-in**: mở chi tiết lịch hẹn để hiện **mã QR lượt khám**, đưa bác sĩ quét. QR chỉ chứa token ngẫu nhiên có hạn 24 giờ và dùng được một lần.
4. **Thanh toán**: sau khi bác sĩ kết thúc khám, vào *Hóa đơn*:
   - *Thanh toán tại quầy*: hiện **mã thanh toán** (QR + 10 ký tự) để thu ngân quét.
   - *Chuyển khoản QR*: hiện mã VietQR có sẵn số tiền và nội dung. Hệ thống tự xác nhận khi tiền về.
5. **Nhận thuốc**: thanh toán đủ xong mới xuống nhà thuốc. Thông báo sẽ nhắc bước này.
6. **Lượt khám**: xem bệnh án, chẩn đoán, kết quả xét nghiệm/hình ảnh, đơn thuốc (đã cấp bao nhiêu), hóa đơn của từng lần khám.

## Lễ tân (`RECEPTIONIST`) – `/reception`

- Xem lịch theo ngày và trạng thái.
- **Xác nhận** lịch `Pending`.
- **Check-in tại quầy** (không cần QR) cho lịch `Pending`/`Confirmed`, **chỉ trong đúng ngày hẹn**. Bác sĩ nhận thông báo bệnh nhân đã đến.

## Bác sĩ (`DOCTOR`) – `/doctor`

1. *Lịch làm việc*: đăng ký lịch, chờ admin duyệt. Lịch được duyệt sẽ tự sinh slot.
2. *Lịch hẹn*: xác nhận lịch của mình.
3. *Quét QR*: check-in bệnh nhân bằng mã QR lượt khám. Bác sĩ chỉ quét được lượt khám được phân cho mình.
4. *Lượt khám*: với mỗi bệnh nhân đã check-in:
   - **Lập bệnh án / đơn thuốc**: mở sẵn bệnh án của lịch hẹn (hoặc form tạo mới với mã lịch điền sẵn). Gồm triệu chứng, khám, kết luận, điều trị, chẩn đoán (ICD), đơn thuốc.
   - **Chỉ định** xét nghiệm / chẩn đoán hình ảnh.
   - **Chuyển khoa** cho bác sĩ khoa khác, giữ nguyên lượt khám.
   - **Kết thúc lượt khám**: chỉ được khi đã có bệnh án và mọi chỉ định đã có kết quả hoặc đã hủy. Sau đó bệnh án được ký; đơn thuốc và bệnh án bị khóa.

## Điều dưỡng (`NURSE`) – `/nurse`

- Hàng đợi bệnh nhân đã check-in đang chờ khám (toàn viện).
- Xem chỉ định của từng lượt khám, **bắt đầu** chỉ định. Không nhập kết quả.

## Kỹ thuật viên (`TECHNICIAN`) – `/technician`

- Hàng đợi xét nghiệm và chẩn đoán hình ảnh.
- **Bắt đầu** và **nhập kết quả** (giá trị, đơn vị, khoảng tham chiếu, kết luận). Kết quả xét nghiệm nhận ảnh JPG/PNG tải từ máy (tối đa 10 MB); ảnh được lưu riêng tư và chỉ người có quyền xem hồ sơ mới tải được. Bệnh nhân được báo khi có kết quả.

## Thu ngân (`CASHIER`) – `/cashier`

1. **Quét mã thanh toán** bệnh nhân đưa (camera hoặc gõ mã).
   - Đã có hóa đơn: mở ngay.
   - Chưa có: bấm **Lập hóa đơn**. Nếu chưa lập được, hệ thống ghi rõ lý do (ví dụ lượt khám chưa kết thúc).
2. Hóa đơn gồm **phí dịch vụ** + **thuốc theo đơn** (số lượng kê × giá tại thời điểm lập). Ca không kê đơn chỉ có phí dịch vụ.
3. Bệnh nhân chọn hình thức:
   - **Tiền mặt**: nhập số tiền khách đưa, hệ thống tính tiền thối.
   - **Chuyển khoản QR**: bấm là tạo mã. Có webhook SePay thì tự xác nhận; chưa có thì thu ngân kiểm tra tài khoản rồi bấm *Đã nhận tiền (xác nhận thủ công)*.
4. **Hoàn tiền** một phần hoặc toàn bộ cho từng khoản thu, ví dụ khi nhà thuốc cấp thiếu thuốc.

## Dược sĩ (`PHARMACIST`) – `/pharmacy`

- Hàng đợi đơn thuốc kèm trạng thái thanh toán: *Đã thanh toán*, *Chưa thanh toán*, *Chưa lập hóa đơn*.
- **Chỉ cấp được đơn đã thanh toán.** Cấp theo FEFO (lô còn hạn, hết hạn sớm nhất trước). Tồn kho trừ trong cùng giao dịch, có sổ kho.
- Nhập lô thuốc mới, điều chỉnh tồn kho, cảnh báo lô sắp hết hạn.
- Mở **Danh mục thuốc** trên thanh điều hướng để thêm/sửa/ngừng cung cấp thuốc (cần quyền `medicines.manage`).

## Kế toán trưởng (`ACCOUNTANT`) – `/accounting`

- Báo cáo theo khoảng ngày (giờ Việt Nam): tiền thu, hoàn tiền, doanh thu thuần, công nợ; chia theo hình thức thanh toán và theo ngày.
- Danh sách hóa đơn trong kỳ, lọc theo trạng thái. **Chỉ xem**, không thu tiền.

## Trưởng phòng nhân sự (`HR_MANAGER`) – `/hr`

- Tạo tài khoản, khóa/mở khóa, đổi vai trò cho: lễ tân, điều dưỡng, kỹ thuật viên, dược sĩ, thu ngân, kế toán.
- Không thao tác được tài khoản quản trị, bác sĩ, bệnh nhân hay trưởng phòng nhân sự khác (server chặn, trả 403).
- Danh sách nhân sự và hồ sơ lương lọc được theo vai trò/trạng thái; bảng lương lọc theo tên/vai trò. Các danh sách có phân trang.
- Quản lý đăng ký lịch khám định kỳ của bác sĩ (duyệt/từ chối, sửa, hủy hoặc xóa); lịch trực nhân viên có thể được phân công theo ngày, giờ, khu vực và chi tiết công việc.
- Lịch bác sĩ có lọc bác sĩ/trạng thái, sắp xếp theo thứ trong tuần và phân trang. Trang **Lịch trực** lọc theo nhân viên, vai trò, trạng thái, khoảng ngày; sắp xếp theo ngày và phân trang.
- Xem, sửa, xóa, duyệt/từ chối đăng ký ca; phân công hoặc thay đổi ngày, giờ, khu vực và chi tiết công việc cho nhân viên trong trang **Lịch trực**.

## Nhân viên và bác sĩ – `/staff-schedules`

- Bác sĩ, điều dưỡng và nhân viên hỗ trợ đăng ký ca làm; đăng ký chờ phòng nhân sự duyệt.
- Sau khi duyệt, nhân viên xem được ngày/giờ, khu vực hoặc khoa, chi tiết công việc và ghi chú phân công. Nhân viên chỉ xem và hủy đăng ký đang chờ của chính mình.

## Quản trị (`ADMIN`) – `/admin`

- Quản lý toàn bộ người dùng và vai trò, khoa, bác sĩ, lịch làm việc (duyệt/từ chối), slot, thông báo, tin tức, bài viết sức khỏe.
- Xem được mọi trang của các vai trò khác để hỗ trợ.

## Thông báo tự động

| Sự kiện | Người nhận |
|---|---|
| Đặt lịch / hủy lịch | Bệnh nhân, bác sĩ |
| Xác nhận lịch | Bệnh nhân |
| Duyệt / từ chối lịch làm việc | Bác sĩ |
| Check-in tại quầy | Bác sĩ |
| Có kết quả xét nghiệm / CĐHA | Bệnh nhân |
| Kết thúc khám (mời ra thu ngân) | Bệnh nhân |
| Hóa đơn mới, thanh toán thành công (mời xuống nhà thuốc) | Bệnh nhân (+ thu ngân khi chuyển khoản) |
| Đã cấp thuốc | Bệnh nhân |

## Kiểm tra toàn bộ luồng

`pwsh scripts/smoke-test.ps1` chạy đúng các bước trên bằng tài khoản seed, trên database tạm. Xem [SETUP.vi.md](SETUP.vi.md#7-kiểm-tra).
