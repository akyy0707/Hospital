# Workflows by role

[Tiếng Việt](WORKFLOWS.vi.md) · [Setup](SETUP.en.md) · [Deployment](DEPLOYMENT.en.md) · [README](../README.en.md)

## One visit end to end

```text
Patient books ──> Receptionist/Doctor confirms ──> Check-in (QR or at the desk)
   ──> Doctor examines: medical record, diagnosis, lab / imaging orders, referral
   ──> Technician enters results ──> Doctor prescribes ──> Doctor CLOSES the visit
   ──> Patient shows payment code ──> Cashier bills, takes cash / SePay QR
   ──> Pharmacy dispenses (only after payment) ──> Patient reviews the whole visit
```

Main states:

| Entity | States |
|---|---|
| Appointment | `Pending` → `Confirmed` → `CheckedIn` → `Completed` (or `Cancelled`) |
| Encounter (visit) | `Open` → `Closed` |
| Medical record | `Draft` → `Signed` (when the visit closes; read-only afterwards) |
| Service order item | `Pending` → `InProgress` → `Completed` (or `Cancelled`) |
| Invoice | `Unpaid` → `PartiallyPaid` → `Paid` (`PartiallyRefunded`, `Refunded` after refunds) |

## Patient (`PATIENT`)

1. **Book**: *Đặt lịch* menu. Pick a doctor and service, or pick a department and let the system assign a doctor. Past times and overlapping doctor bookings are rejected.
2. **My appointments**: view and cancel upcoming appointments. The patient is notified when an appointment is confirmed.
3. **Check-in**: open the appointment to show the **visit QR code** for the doctor to scan. It only holds a random token valid for 24 hours and can be used once.
4. **Pay**: after the doctor closes the visit, go to *Hóa đơn* (Invoices):
   - *Thanh toán tại quầy* (pay at the desk): shows a **payment code** (QR + 10 characters) for the cashier to scan.
   - *Chuyển khoản QR* (QR transfer): shows a VietQR code with the amount and reference pre-filled. Payment is confirmed automatically when the money arrives.
5. **Collect medicines**: go to the pharmacy only after paying in full. A notification reminds the patient.
6. **Visits**: review the record, diagnoses, lab/imaging results, prescriptions (how much was dispensed) and the invoice of each visit.

## Receptionist (`RECEPTIONIST`) – `/reception`

- List appointments by date and status.
- **Confirm** `Pending` appointments.
- **Desk check-in** (no QR) for `Pending`/`Confirmed` appointments, **on the appointment day only**. The doctor is notified.

## Doctor (`DOCTOR`) – `/doctor`

1. *Schedules*: submit working schedules for admin approval. Approved schedules generate slots automatically.
2. *Appointments*: confirm own appointments.
3. *Scan QR*: check patients in with the visit QR. Doctors can only scan visits assigned to them.
4. *Visits*: for each checked-in patient:
   - **Medical record / prescription**: opens the record of that appointment (or a new-record form pre-filled with the appointment). Covers symptoms, examination, conclusion, treatment, ICD diagnoses and prescriptions.
   - **Order** lab tests / imaging.
   - **Refer** to a doctor in another department within the same visit.
   - **Close the visit**: only when a medical record exists and every order has a result or was cancelled. The record is then signed; prescriptions and the record become read-only.

## Nurse (`NURSE`) – `/nurse`

- Hospital-wide queue of checked-in patients waiting for examination.
- View each visit's orders and **start** them. Nurses cannot enter results.

## Technician (`TECHNICIAN`) – `/technician`

- Lab and imaging queues.
- **Start** and **enter results** (value, unit, reference range, conclusion). Lab results accept JPG/PNG images uploaded from the workstation (up to 10 MB); images are stored privately and can only be downloaded by users authorized to view the record. The patient is notified.

## Cashier (`CASHIER`) – `/cashier`

1. **Scan the payment code** shown by the patient (camera or typed).
   - An invoice already exists: it opens immediately.
   - None yet: press **Lập hóa đơn** (create invoice). If that is not possible yet, the reason is shown (e.g. the visit is still open).
2. The invoice contains the **service fee** + **prescribed medicines** (prescribed quantity × price at billing time). Visits without prescriptions are billed for the service only.
3. The patient chooses:
   - **Cash**: enter the amount handed over; change is calculated.
   - **QR transfer**: a code is generated on click. With the SePay webhook configured it is confirmed automatically; otherwise the cashier checks the bank account and presses *Đã nhận tiền (xác nhận thủ công)* (confirm manually).
4. **Refund** part or all of a payment, e.g. when the pharmacy could not dispense everything.

## Pharmacist (`PHARMACIST`) – `/pharmacy`

- Prescription queue with payment status: *Paid*, *Unpaid*, *No invoice*.
- **Only paid prescriptions can be dispensed.** Dispensing follows FEFO (non-expired batch with the earliest expiry first). Stock is deducted in the same transaction and recorded in the stock ledger.
- Receive new batches, adjust stock, see batches close to expiry.
- Open **Medicine catalog** from the navigation to add, edit or deactivate medicines (requires `medicines.manage`).

## Chief accountant (`ACCOUNTANT`) – `/accounting`

- Report for a date range (Vietnam time): collected, refunded, net revenue, outstanding; broken down by payment method and by day.
- Invoices in the period, filterable by status. **Read-only**; cannot take payments.

## HR manager (`HR_MANAGER`) – `/hr`

- Create accounts, lock/unlock and change roles for: receptionists, nurses, technicians, pharmacists, cashiers, accountants.
- Cannot touch administrator, doctor, patient or other HR manager accounts (enforced by the server, returns 403).
- Staff and salary-profile lists can be filtered by role/status; payroll rows by employee name/role. Lists are paginated.
- Manage doctors' recurring clinic schedule requests (approve/reject, edit, cancel, or delete); staff shifts can be assigned by date, time, work area, and task details.
- Doctor schedules can be filtered by doctor/status, sorted by weekday, and paginated. The **Staff schedules** tab filters by employee, role, status, and date range; it sorts by date and is paginated.
- Review, edit, delete, approve/reject shift requests, and assign or change staff member, date, time, work area, and task details in the **Staff schedules** tab.

## Staff and doctors – `/staff-schedules`

- Doctors, nurses, and support staff can request shifts; requests remain pending until HR approves them.
- After approval, staff can view their date/time, assigned area or department, task details, and HR notes. Staff can only view their own schedules and cancel their own pending requests.

## Administrator (`ADMIN`) – `/admin`

- Manage all users and roles, departments, doctors, schedules (approve/reject), slots, notifications, news and health articles.
- Can open every other role's pages for support.

## Automatic notifications

| Event | Recipients |
|---|---|
| Appointment booked / cancelled | Patient, doctor |
| Appointment confirmed | Patient |
| Schedule approved / rejected | Doctor |
| Desk check-in | Doctor |
| Lab / imaging result available | Patient |
| Visit closed (go to the cashier) | Patient |
| New invoice, payment succeeded (go to the pharmacy) | Patient (+ cashier for transfers) |
| Medicines dispensed | Patient |

## Verify every workflow

`pwsh scripts/smoke-test.ps1` runs exactly these steps with the seed accounts against a throwaway database. See [SETUP.en.md](SETUP.en.md#7-verify).
