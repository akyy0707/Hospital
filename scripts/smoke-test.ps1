#Requires -Version 7
# PowerShell 5 gửi body tiếng Việt sai mã hóa, nên script cần pwsh 7+.
param([string]$Database = 'HospitalDb_smoketest', [int]$Port = 5195)
$ErrorActionPreference = 'Stop'
# Kiểm thử end-to-end mọi vai trò trên database tạm (tự tạo rồi xóa).
# Yêu cầu: SQL Server cục bộ (Windows auth), sqlcmd, backend/.env có Seed__Enabled=true.
Set-Location (Join-Path $PSScriptRoot '..\backend')
$db = $Database
$base = "http://localhost:$Port/api"
sqlcmd -S localhost -E -C -b -Q "IF DB_ID('$db') IS NOT NULL BEGIN ALTER DATABASE [$db] SET SINGLE_USER WITH ROLLBACK IMMEDIATE; DROP DATABASE [$db]; END" | Out-Null

# Chỉ đổi DB; mọi cấu hình khác (JWT, Seed__*) đọc từ backend/.env
$env:ConnectionStrings__DefaultConnection = "Server=localhost;Database=$db;Trusted_Connection=True;TrustServerCertificate=True;"
$env:ASPNETCORE_ENVIRONMENT = 'Development'
$env:ASPNETCORE_URLS = "http://localhost:$Port"

$script:pass = 0; $script:fail = 0
function Step([string]$name, [scriptblock]$body) {
    try {
        $detail = & $body
        $script:pass++
        "  [OK]   $name$(if ($detail) { " - $detail" })"
    } catch {
        $script:fail++
        $msg = $_.ErrorDetails.Message
        if (-not $msg) { $msg = $_.Exception.Message }
        "  [FAIL] $name - $msg"
    }
}
function Expect([bool]$cond, [string]$message) { if (-not $cond) { throw $message } }
function Api([string]$method, [string]$path, $headers, $body = $null) {
    $args = @{ Uri = "$base$path"; Method = $method; Headers = $headers; ContentType = 'application/json' }
    if ($null -ne $body) { $args.Body = ($body | ConvertTo-Json -Depth 6) }
    Invoke-RestMethod @args
}
function ApiList([string]$method, [string]$path, $headers, $body = $null) {
    $r = Api $method $path $headers $body
    $items = [System.Collections.Generic.List[object]]::new()
    foreach ($e in $r) { $items.Add($e) }
    return ,$items.ToArray()
}
function Status([string]$method, [string]$path, $headers, $body = $null) {
    try { Api $method $path $headers $body | Out-Null; 200 } catch { [int]$_.Exception.Response.StatusCode }
}

# Đọc tài khoản seed từ backend/.env
$envMap = @{}
Get-Content '.env' | Where-Object { $_ -match '^\s*Seed__' } | ForEach-Object {
    $k, $v = $_ -split '=', 2; $envMap[$k.Trim()] = $v.Trim().Trim('"')
}
$defaultPassword = $envMap['Seed__DefaultPassword']
function Account([string]$role) {
    $pw = $envMap["Seed__${role}__Password"]; if (-not $pw) { $pw = $defaultPassword }
    @{ Username = $envMap["Seed__${role}__Username"]; Password = $pw }
}

$log = Join-Path $env:TEMP 'e2e_flow_app.txt'
# Build vào thư mục tạm để không đụng backend/bin (có thể đang bị backend dev khóa).
$artifacts = Join-Path $env:TEMP 'healhub_smoke_artifacts'
$app = Start-Process dotnet -ArgumentList "run --no-launch-profile --artifacts-path `"$artifacts`"" -RedirectStandardOutput $log -RedirectStandardError "$log.err" -PassThru -WindowStyle Hidden
try {
    for ($i = 0; $i -lt 120; $i++) {
        Start-Sleep -Seconds 2
        if ((Get-Content $log -Raw -ErrorAction SilentlyContinue) -match 'Now listening') { break }
        if ($app.HasExited) { Get-Content $log -Tail 20; Get-Content "$log.err" -Tail 10; throw 'app exited' }
    }

    "== 1. Seed: mỗi vai trò một tài khoản đăng nhập được"
    $tok = @{}
    foreach ($role in 'Admin','Doctor','Patient','Pharmacist','Cashier','Receptionist','Nurse','Technician','Accountant','HrManager') {
        Step "đăng nhập $role" {
            $a = Account $role
            $r = Api POST '/Auth/login' @{} @{ usernameOrEmail = $a.Username; password = $a.Password }
            $tok[$role] = @{ Authorization = "Bearer $($r.token)" }
            "$($a.Username) -> $($r.role)"
        }
    }
    $P = $tok.Patient; $D = $tok.Doctor; $R = $tok.Receptionist; $N = $tok.Nurse; $T = $tok.Technician
    $C = $tok.Cashier; $PH = $tok.Pharmacist; $AC = $tok.Accountant; $HR = $tok.HrManager; $AD = $tok.Admin

    "== 2. Bệnh nhân đặt lịch"
    $doctor = Api GET '/Doctors/me' $D
    $day = (Get-Date).Date.AddDays(1); while ($day.DayOfWeek -in 'Saturday','Sunday') { $day = $day.AddDays(1) }
    $script:service = $null; $script:slot = $null; $script:appt = $null
    Step 'chọn dịch vụ theo khoa của bác sĩ' {
        $script:service = (ApiList GET "/Services/department/$($doctor.departmentId)" $P)[0]
        Expect ($null -ne $script:service) 'không có dịch vụ'
        "$($script:service.serviceName) $($script:service.price)"
    }
    Step 'lấy slot trống' {
        $script:slot = (ApiList GET "/Appointments/available-slots?doctorId=$($doctor.doctorId)&date=$($day.ToString('yyyy-MM-dd'))" $P)[0]
        Expect ($null -ne $script:slot) "không có slot ngày $($day.ToString('dd/MM'))"
        "$($day.ToString('dd/MM')) $($script:slot.startTime)"
    }
    Step 'đặt lịch' {
        $r = Api POST '/Appointments' $P @{ doctorId = $doctor.doctorId; departmentId = $doctor.departmentId; serviceId = $script:service.serviceId; slotId = $script:slot.slotId; reason = 'Đau ngực khi gắng sức' }
        $script:appt = $r.data
        "mã $($script:appt.appointmentCode)"
    }

    "== 3. Lễ tân"
    Step 'xem lịch trong ngày hẹn' {
        $all = (ApiList GET "/Appointments/all?date=$($day.ToString('yyyy-MM-dd'))" $R)
        Expect ([bool]($all | Where-Object { $_.appointmentId -eq $script:appt.appointmentId })) 'không thấy lịch'
    }
    Step 'xác nhận lịch' { Expect ((Status PUT "/Appointments/$($script:appt.appointmentId)/confirm" $R) -eq 200) 'confirm lỗi' }
    Step 'check-in tại quầy trước ngày hẹn bị từ chối (409)' {
        $s = Status POST "/encounters/appointments/$($script:appt.appointmentId)/check-in" $R
        Expect ($s -eq 409) "trả $s"
    }

    "== 4. Check-in bằng QR"
    $script:enc = $null
    Step 'bệnh nhân tạo QR, bác sĩ quét' {
        $qr = Api POST "/encounters/appointments/$($script:appt.appointmentId)/qr" $P
        $res = Api POST '/encounters/qr/resolve' $D @{ token = $qr.qrToken }
        $script:enc = $res.encounterId
        "encounter #$($script:enc)"
    }
    Step 'QR đã dùng không quét lại được' {
        # token cũ đã consumed; tạo token mới bị chặn vì lịch đã CheckedIn
        $s = Status POST "/encounters/appointments/$($script:appt.appointmentId)/qr" $P
        Expect ($s -ne 200) "vẫn tạo được QR ($s)"
    }
    Step 'điều dưỡng thấy bệnh nhân trong hàng đợi' {
        Expect ([bool]((ApiList GET '/encounters/queue' $N) | Where-Object { $_.encounterId -eq $script:enc })) 'không có trong hàng đợi'
    }

    "== 5. Bác sĩ khám"
    $script:record = $null; $script:item = $null
    Step 'lập bệnh án' {
        $script:record = Api POST '/MedicalRecords' $D @{ appointmentId = $script:appt.appointmentId; symptoms = 'Đau ngực'; examination = 'Huyết áp 140/90'; conclusion = 'Theo dõi tăng huyết áp'; treatment = 'Dùng thuốc, tái khám sau 2 tuần' }
        "bệnh án #$($script:record.medicalRecordId)"
    }
    Step 'thêm chẩn đoán chính' { Api POST '/Diagnoses' $D @{ medicalRecordId = $script:record.medicalRecordId; diagnosisCode = 'I10'; diagnosisName = 'Tăng huyết áp vô căn'; isPrimary = $true } | Out-Null }
    Step 'chỉ định xét nghiệm' {
        $items = (ApiList POST '/service-orders' $D @{ encounterId = $script:enc; items = @(@{ type = 'Lab'; name = 'Công thức máu' }) })
        $script:item = $items[0].serviceOrderItemId
        "item #$($script:item)"
    }
    Step 'chưa có kết quả thì không kết thúc được (409)' {
        $s = Status POST "/encounters/$($script:enc)/close" $D
        Expect ($s -eq 409) "trả $s"
    }

    "== 6. Kỹ thuật viên"
    Step 'thấy chỉ định trong hàng đợi' { Expect ([bool]((ApiList GET '/service-orders/queue?type=Lab' $T) | Where-Object { $_.serviceOrderItemId -eq $script:item })) 'không thấy' }
    Step 'điều dưỡng không nhập được kết quả (403)' {
        $s = Status POST "/service-orders/items/$($script:item)/lab-result" $N @{ result = '1' }
        Expect ($s -eq 403) "trả $s"
    }
    Step 'bắt đầu và nhập kết quả' {
        Api POST "/service-orders/items/$($script:item)/start" $T | Out-Null
        Api POST "/service-orders/items/$($script:item)/lab-result" $T @{ result = '5.2'; unit = 'T/L'; referenceRange = '4.0-10.0'; conclusion = 'Bình thường' } | Out-Null
    }

    "== 7. Kê đơn và kết thúc khám"
    $script:rx = $null; $script:medicine = $null
    Step 'kê đơn thuốc' {
        $script:medicine = (ApiList GET '/Medicines?keyword=Paracetamol&onlyActive=true' $D)[0]
        $script:rx = Api POST '/Prescriptions' $D @{ medicalRecordId = $script:record.medicalRecordId; note = 'Uống sau ăn'; items = @(@{ medicineId = $script:medicine.medicineId; quantity = 10; dosage = '1 viên'; frequency = '2 lần/ngày'; duration = '5 ngày' }) }
        "$($script:rx.prescriptionCode): $($script:medicine.medicineName) x10"
    }
    Step 'bệnh án hiển thị đơn vừa kê (tải lại trang)' {
        $detail = Api GET "/MedicalRecords/$($script:record.medicalRecordId)" $D
        $found = @($detail.prescriptions) | Where-Object { $_.prescriptionId -eq $script:rx.prescriptionId }
        Expect ([bool]$found) 'không thấy đơn trong chi tiết bệnh án'
        Expect ($found.medicalRecordId -eq $script:record.medicalRecordId) "medicalRecordId = '$($found.medicalRecordId)'"
    }
    Step 'kết thúc lượt khám' { Expect ((Status POST "/encounters/$($script:enc)/close" $D) -eq 200) 'close lỗi' }
    Step 'không sửa đơn sau khi kết thúc (400)' {
        $s = Status PUT "/Prescriptions/$($script:rx.prescriptionId)/items/$($script:rx.items[0].prescriptionItemId)" $D @{ quantity = 20 }
        Expect ($s -eq 400) "trả $s"
    }
    Step 'không sửa bệnh án đã ký (400)' {
        $s = Status PUT "/MedicalRecords/$($script:record.medicalRecordId)" $D @{ conclusion = 'sửa' }
        Expect ($s -eq 400) "trả $s"
    }

    "== 8. Thu ngân (thanh toán trước khi lấy thuốc)"
    $script:invoice = $null; $script:batch = $null
    Step 'nhà thuốc chưa cấp được khi chưa có hóa đơn' {
        $script:batch = (ApiList GET "/pharmacist/batches/$($script:medicine.medicineId)" $PH)[0]
        $s = Status POST "/pharmacist/prescriptions/$($script:rx.prescriptionId)/dispensations" $PH @{ idempotencyKey = 'e2e-rx-1'; items = @(@{ prescriptionItemId = $script:rx.items[0].prescriptionItemId; medicineBatchId = $script:batch.medicineBatchId; quantityDispensed = 10 }) }
        Expect ($s -ne 200) "cấp được ($s)"
        "trả $s"
    }
    Step 'bệnh nhân lấy mã, thu ngân quét và lập hóa đơn' {
        $code = Api GET "/invoices/my/payment-code/$($script:enc)" $P
        $lookup = Api GET "/invoices/lookup?code=HEALHUB-PAY:$($code.paymentCode)" $C
        Expect ($lookup.canCreateInvoice) "không lập được: $($lookup.blockingReason)"
        $script:invoice = Api POST '/invoices' $C @{ encounterId = $script:enc }
        $expected = [decimal]$script:service.price + 10 * [decimal]$script:medicine.price
        Expect ([decimal]$script:invoice.totalAmount -eq $expected) "tổng $($script:invoice.totalAmount) khác $expected"
        "$($script:invoice.invoiceNumber) = $($script:invoice.totalAmount) ($(@($script:invoice.items).Count) dòng)"
    }
    Step 'kế toán xem được hóa đơn nhưng không thu được (403)' {
        $s = Status POST "/invoices/$($script:invoice.invoiceId)/payments" $AC @{ amount = 1; method = 'CASH'; idempotencyKey = 'x' }
        Expect ($s -eq 403) "trả $s"
    }
    Step 'hàng đợi nhà thuốc hiện chưa thanh toán' {
        $q = (ApiList GET '/pharmacist/prescriptions' $PH) | Where-Object { $_.prescriptionId -eq $script:rx.prescriptionId }
        Expect ($q.paymentStatus -eq 'Unpaid') "trạng thái $($q.paymentStatus)"
    }
    Step 'chưa thanh toán thì chưa có mã nhận thuốc' {
        $pk = Api GET "/invoices/my/medicine-pickup/$($script:enc)" $P
        Expect ($pk.status -eq 'Unpaid' -and -not $pk.pickupCode) "status $($pk.status), code '$($pk.pickupCode)'"
    }
    Step 'thu tiền mặt đủ' {
        $paid = Api POST "/invoices/$($script:invoice.invoiceId)/payments" $C @{ amount = $script:invoice.totalAmount; method = 'CASH'; idempotencyKey = 'e2e-cash-1' }
        Expect ($paid.status -eq 'Paid') "trạng thái $($paid.status)"
    }
    Step 'thanh toán xong có QR nhận thuốc' {
        $script:pickup = Api GET "/invoices/my/medicine-pickup/$($script:enc)" $P
        Expect ($script:pickup.status -eq 'Ready' -and $script:pickup.pickupCode) "status $($script:pickup.status)"
        "mã $($script:pickup.pickupCode)"
    }

    "== 9. Nhà thuốc"
    Step 'nhà thuốc quét QR nhận thuốc thấy đúng đơn đã thanh toán' {
        $r = Api GET "/pharmacist/pickup?code=HEALHUB-RX:$($script:pickup.pickupCode)" $PH
        Expect ($r.isPaid) "paymentStatus $($r.paymentStatus)"
        Expect ([bool](@($r.prescriptions) | Where-Object { $_.prescriptionId -eq $script:rx.prescriptionId })) 'không thấy đơn'
        Expect ((Status GET "/pharmacist/pickup?code=HEALHUB-RX:$($script:pickup.pickupCode)" $P) -eq 403) 'bệnh nhân gọi được API nhà thuốc'
        $r.patientName
    }
    Step 'cấp thuốc sau khi đã thanh toán' {
        $before = $script:batch.quantityOnHand
        Api POST "/pharmacist/prescriptions/$($script:rx.prescriptionId)/dispensations" $PH @{ idempotencyKey = 'e2e-rx-2'; items = @(@{ prescriptionItemId = $script:rx.items[0].prescriptionItemId; medicineBatchId = $script:batch.medicineBatchId; quantityDispensed = 10 }) } | Out-Null
        $after = ((ApiList GET "/pharmacist/batches/$($script:medicine.medicineId)" $PH) | Where-Object { $_.medicineBatchId -eq $script:batch.medicineBatchId }).quantityOnHand
        Expect ($after -eq $before - 10) "tồn $before -> $after"
        "tồn $before -> $after"
    }
    Step 'nhận đủ thuốc: bệnh nhân thấy đã nhận, quét lại báo đã nhận đủ' {
        $pk = Api GET "/invoices/my/medicine-pickup/$($script:enc)" $P
        Expect ($pk.status -eq 'Collected') "status $($pk.status)"
        $r = Api GET "/pharmacist/pickup?code=$($script:pickup.pickupCode)" $PH
        Expect (@($r.prescriptions).Count -eq 0 -and $r.message) "còn $(@($r.prescriptions).Count) đơn"
        $r.message
    }

    "== 10. Bệnh nhân xem lại"
    Step 'chi tiết lượt khám đầy đủ' {
        $d = Api GET "/Patients/me/encounters/$($script:enc)" $P
        Expect ($d.medicalRecord.diagnoses.Count -eq 1) 'thiếu chẩn đoán'
        Expect ($d.serviceItems[0].result -eq '5.2') 'thiếu kết quả'
        Expect ($d.prescriptions[0].dispensationStatus -eq 'Dispensed') "đơn: $($d.prescriptions[0].dispensationStatus)"
        Expect ($d.invoice.status -eq 'Paid') "hóa đơn: $($d.invoice.status)"
        'bệnh án, chẩn đoán, kết quả, đơn đã cấp, hóa đơn đã trả'
    }
    Step 'có thông báo' {
        $n = (ApiList GET '/Notification/me' $P)
        Expect ($n.Count -ge 4) "chỉ có $($n.Count)"
        "$($n.Count) thông báo"
    }

    "== 11. Trưởng phòng và quản trị"
    Step 'kế toán: báo cáo có khoản vừa thu' {
        $today = (Get-Date).ToString('yyyy-MM-dd')
        $rep = Api GET "/reports/revenue?from=$today&to=$today" $AC
        Expect ([decimal]$rep.totalCollected -ge [decimal]$script:invoice.totalAmount) "thu $($rep.totalCollected)"
        "thu hôm nay $($rep.totalCollected)"
    }
    Step 'nhân sự: xem nhân viên, không xem được admin API (403)' {
        $staff = Api GET '/hr/staff' $HR
        Expect ((Status GET '/User' $HR) -eq 403) 'HR vào được /User'
        "$(@($staff.staff).Count) nhân viên"
    }
    Step 'admin: xem toàn bộ người dùng' { "$((ApiList GET '/User' $AD).Count) người dùng" }
    Step 'bệnh nhân không đọc được bệnh án người khác (403)' {
        Expect ((Status GET '/MedicalRecords/patient/999999' $P) -eq 403) 'đọc được'
    }
    Step 'tin tức và bài viết sức khỏe mẫu (khách xem được, bản nháp bị ẩn)' {
        $news = ApiList GET '/News/published' @{}
        $articles = ApiList GET '/HealthArticles/published' @{}
        Expect ($news.Count -ge 7) "tin tức: $($news.Count)"
        Expect ($articles.Count -ge 8) "bài viết: $($articles.Count)"
        Expect (-not ($news | Where-Object { $_.slug -eq 'lich-lam-viec-dip-nghi-le' })) 'bản nháp lộ ra trang công khai'
        Expect ([bool]((ApiList GET '/News' $AD) | Where-Object { $_.slug -eq 'lich-lam-viec-dip-nghi-le' })) 'admin không thấy bản nháp'
        "$($news.Count) tin, $($articles.Count) bài viết"
    }
}
finally {
    # Chỉ dừng cây tiến trình do script này khởi động (dotnet run -> backend), không đụng backend khác.
    if (-not $app.HasExited) { taskkill /PID $app.Id /T /F | Out-Null }
    Start-Sleep -Seconds 1
    sqlcmd -S localhost -E -C -b -Q "IF DB_ID('$db') IS NOT NULL BEGIN ALTER DATABASE [$db] SET SINGLE_USER WITH ROLLBACK IMMEDIATE; DROP DATABASE [$db]; END" | Out-Null
    "== Kết quả: $script:pass OK, $script:fail FAIL (DB tạm đã xóa)"
}
