# 🏥 HealHub – Hospital Management System

HealHub is a hospital management system built with **ASP.NET Core Web API (.NET 10) + Entity Framework Core + SQL Server** and a **React 19 + Vite** frontend. It covers patients, doctors, departments, schedules, appointments, encounters, medical records, prescriptions, lab and imaging orders, pharmacy, billing and payments (cash and SePay bank-transfer QR), notifications and hospital content.

🌐 [Tiếng Việt](README.md) | English

## 📚 Documentation

| Document | Content |
|---|---|
| [docs/SETUP.en.md](docs/SETUP.en.md) | Detailed local development setup (SQL Server, `.env`, migrations, running backend and frontend) |
| [docs/DEPLOYMENT.en.md](docs/DEPLOYMENT.en.md) | Docker Compose, GitHub Actions CI/CD, server deployment, JWT key rotation |
| [docs/WORKFLOWS.en.md](docs/WORKFLOWS.en.md) | Business workflows per role and how to test them |

## ⚡ Quick start

**With Docker** (requires Docker Desktop or Docker Engine):

```powershell
Copy-Item .env.example .env   # fill in MSSQL_SA_PASSWORD, Jwt__Key, Seed__*...
docker compose up -d --build
# Open http://localhost:8080
```

**Without Docker** (requires .NET 10 SDK, Node 22, SQL Server):

```powershell
Copy-Item backend\.env.example backend\.env    # fill in connection string, Jwt__Key, Seed__*
Copy-Item frontend\.env.example frontend\.env
cd backend; dotnet ef database update; dotnet run
# in another terminal
cd frontend; npm ci; npm run dev
```

## 🧱 Tech stack

| Layer | Technology |
|---|---|
| Backend | ASP.NET Core Web API, .NET 10, C# 14, EF Core 10 (code first + migrations), SignalR, JWT bearer auth |
| Database | Microsoft SQL Server 2019/2022 |
| Frontend | React 19, Vite, React Router, Axios, Bootstrap |
| Tests | xUnit (`backend.Tests`), ESLint, `scripts/smoke-test.ps1` end-to-end |
| Delivery | Docker (backend on `aspnet:10.0`, frontend on `nginx`), GitHub Actions, GHCR |

Backend layering: `Model → Service → Controller → API`, with `HospitalDbContext` for data access.

```text
Hospital/
├── backend/            ASP.NET Core Web API
├── backend.Tests/      xUnit tests
├── frontend/           React + Vite (URLs centralized in src/config.js)
├── docs/               Documentation (vi/en)
├── scripts/            smoke-test.ps1
├── docker-compose.yml  SQL Server + backend + frontend (nginx)
└── .github/workflows/  ci.yml, cd.yml
```

## 🔧 Configuration (`.env`)

Secrets (connection string, JWT key, SePay account and API key, seed passwords) live in `.env` files that are **never committed**. The repository only contains the `.env.example` templates:

| File | Used by |
|---|---|
| `backend/.env` | `dotnet run` (loaded at startup by `DotEnv.cs`) |
| `frontend/.env` | `npm run dev` / `npm run build` (`VITE_API_URL` only, never secrets) |
| `.env` (root) | `docker compose` |

Keys use `__` instead of `:` (ASP.NET Core convention), e.g. `Jwt__Key` → `Jwt:Key`. Environment variables already set on the machine or in CI take precedence over `.env`.

| Variable | Meaning |
|---|---|
| `ConnectionStrings__DefaultConnection` | SQL Server connection string |
| `Jwt__Key` | Random string, at least 32 characters. Generate: `[Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(48))` |
| `Jwt__PreviousKeys__0..n` | Old keys still accepted during rotation |
| `Jwt__Issuer`, `Jwt__Audience`, `Jwt__ExpireMinutes` | Token settings |
| `Cors__AllowedOrigins__0` | Frontend origin allowed to call the API |
| `Sepay__BankCode`, `Sepay__AccountNumber`, `Sepay__AccountName` | Bank account receiving transfers |
| `Sepay__WebhookApiKey` | API key of the SePay webhook |
| `Seed__*` | Seed account per role (see below) |

## 👤 Seed accounts

When `Seed__Enabled=true`, the backend creates **one account per role** from `Seed__<Role>__Username/Email/FullName/Password` (Admin, Doctor, Patient, Pharmacist, Cashier, Receptionist, Nurse, Technician, Accountant, HrManager). Roles without their own `Password` use `Seed__DefaultPassword`. Leave `Username` empty to skip a role.

- Existing accounts **keep their password**; the seeder only adds missing roles and profiles.
- `Seed__SampleData=true` adds 4 sample doctors with schedules, sample medicines with stock batches, and the unpaid invoice `INV-DEMO-UNPAID-001`.
- `Seed__Content=true` adds 8 news posts (1 draft) and 8 health articles on backend startup/deploy, even when `Seed__Enabled=false`. Only missing slugs are inserted; deleted sample content is added again on the next startup.
- Departments and services are always seeded.
- Production: change every seed password, then set `Seed__Enabled=false` after the first start.

## 👥 Roles

| Role | Page | Responsibilities |
|---|---|---|
| `ADMIN` | `/admin` | Users, departments, services, schedules approval, content, payments |
| `DOCTOR` | `/doctor` | Schedules, check-in by QR, medical records, orders, prescriptions, close encounter |
| `PATIENT` | `/patient` | Book appointments, QR check-in, view encounters, results, invoices, pay |
| `RECEPTIONIST` | `/reception` | Confirm appointments, front-desk check-in |
| `NURSE` | `/nurse` | Queue, start service orders |
| `TECHNICIAN` | `/technician` | Enter lab and imaging results |
| `PHARMACIST` | `/pharmacy` | Prescription queue, stock by batch (FEFO), dispense paid prescriptions |
| `CASHIER` | `/cashier` | Scan payment code, create invoice, cash or QR payment, refunds |
| `ACCOUNTANT` | `/accounting` | Invoices and revenue reports (read only) |
| `HR_MANAGER` | `/hr` | Manage support-staff accounts (not admin, doctor or patient accounts) |

## 🔄 Visit and payment flow

1. The patient books → checks in (QR or reception desk) → the doctor examines, orders tests, prescribes → the doctor **closes the encounter**.
2. The patient opens **Invoices** and shows the **payment code** to the cashier. The invoice contains service fees and prescribed medicines (visits without a prescription only have service fees).
3. The patient pays **cash** or by **bank-transfer QR** (confirmed automatically by the SePay webhook, or manually by the cashier).
4. Once paid, the patient's **Invoices** page shows a **medicine pickup QR** (`HEALHUB-RX:<code>`). At the **pharmacy**, the pharmacist scans it (`GET /api/pharmacist/pickup?code=`) to open that visit's prescriptions and dispense. Unpaid prescriptions cannot be dispensed. If the pharmacy dispenses less (for example out of stock), the cashier refunds the difference.

Details per role: [docs/WORKFLOWS.en.md](docs/WORKFLOWS.en.md).

## 💳 SePay bank transfer

1. Link the receiving bank account on https://my.sepay.vn.
2. Set `Sepay__BankCode`, `Sepay__AccountNumber`, `Sepay__AccountName`.
3. Create a SePay webhook: event **money in**, URL `https://<domain>/api/payments/sepay/webhook`, authentication **API Key**, and put that key in `Sepay__WebhookApiKey`.

The webhook URL is configured on SePay only, not in the app. Locally SePay cannot reach `localhost`; use a public tunnel (for example ngrok). Without `Sepay__BankCode`/`Sepay__AccountNumber` the QR button is disabled (`GET /api/payments/config`).

## 🔑 JWT key rotation

Tokens carry a `kid` so several keys can be valid at once. Rotate without logging users out: move the current `Jwt__Key` to `Jwt__PreviousKeys__0`, set a new `Jwt__Key`, restart, and remove the previous key after `Jwt__ExpireMinutes`. If a key leaks, replace `Jwt__Key` only; all old tokens become invalid. See [docs/DEPLOYMENT.en.md](docs/DEPLOYMENT.en.md).

## ✅ Tests

```powershell
dotnet test backend.Tests
cd frontend; npm run lint; npm test; npm run build
# End-to-end workflow test on a temporary database (does not touch HospitalDb)
pwsh -File scripts\smoke-test.ps1
```

CI (`.github/workflows/ci.yml`) runs the backend tests, frontend lint and build, and builds both Docker images on every push and pull request. CD (`cd.yml`) pushes images to GHCR and optionally deploys over SSH; see [docs/DEPLOYMENT.en.md](docs/DEPLOYMENT.en.md).

## 🛡️ Permissions, HR and accounting

- Permissions are declared in `backend/Authorization/Permissions.cs` and enforced with `[HasPermission(...)]`. Admins create roles and tick permissions at `/admin/roles`; changes apply on the next request. `ADMIN` has every administrative permission but cannot write medical records or prescriptions.
- HR (`/hr`): staff accounts, salary profiles, monthly payroll (Draft → Approved → Paid). Accounting (`/accounting`): income/expense report with payroll, medicine purchases and other expenses; expense entry.
