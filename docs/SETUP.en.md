# Development setup

[Tiếng Việt](SETUP.vi.md) · [Deployment](DEPLOYMENT.en.md) · [Workflows](WORKFLOWS.en.md) · [README](../README.en.md)

This guide runs HealHub on a local machine (Windows, macOS or Linux) **without Docker**. To run everything in Docker, see [DEPLOYMENT.en.md](DEPLOYMENT.en.md#1-run-with-docker-on-a-local-machine).

## 1. Requirements

| Tool | Version | Notes |
|---|---|---|
| .NET SDK | 10.0.x | `dotnet --version` |
| Node.js | 22 LTS or newer | `node --version` (ships with npm) |
| SQL Server | 2019 / 2022 (Express, Developer) or LocalDB | Must be allowed to create databases |
| dotnet-ef | 10.x | Only for creating migrations: `dotnet tool install -g dotnet-ef` |
| Git | any | |

Optional: `sqlcmd` and PowerShell 7 (`pwsh`) for `scripts/smoke-test.ps1`. Windows PowerShell 5 is not supported by that script.

## 2. Get the source

```powershell
git clone https://github.com/tuanPeo27/Hospital.git
cd Hospital
```

Layout:

```text
Hospital/
├── backend/            ASP.NET Core Web API (.NET 10, EF Core, SignalR)
├── backend.Tests/      xUnit tests
├── frontend/           React 19 + Vite
├── docs/               Documentation (vi/en)
├── scripts/            smoke-test.ps1: end-to-end test across all roles
├── docker-compose.yml  SQL Server + backend + frontend
└── .github/workflows/  CI (build, test, lint, docker) and CD (GHCR + deploy)
```

## 3. Secrets (`.env`)

Sensitive values are **not** stored in source control. Each part has an `.env.example` template; the real `.env` files are ignored by `.gitignore`.

```powershell
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
```

macOS/Linux: `cp backend/.env.example backend/.env && cp frontend/.env.example frontend/.env`.

Edit `backend/.env`:

| Variable | Required | Description |
|---|---|---|
| `ConnectionStrings__DefaultConnection` | Yes | SQL Server connection string. Windows auth: `Server=localhost;Database=HospitalDb;Trusted_Connection=True;TrustServerCertificate=True;`. SQL login: `Server=localhost,1433;Database=HospitalDb;User Id=sa;Password=...;TrustServerCertificate=True;` |
| `Jwt__Key` | Yes | Random string, **at least 32 characters**. Generate: `[Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(48))` (PowerShell) or `openssl rand -base64 48` |
| `Jwt__Issuer`, `Jwt__Audience`, `Jwt__ExpireMinutes` | Yes | Keep the defaults unless you have a reason |
| `Jwt__PreviousKeys__0` | No | Only during key rotation, see [DEPLOYMENT.en.md](DEPLOYMENT.en.md#6-jwt-key-rotation) |
| `Cors__AllowedOrigins__0` | Yes | Frontend origin, default `http://localhost:5173` |
| `Sepay__*` | No | Bank account for QR transfers. If empty the QR button is disabled; everything else works |
| `Seed__*` | No | Initial account per role, see section 5 |

Naming: `__` (double underscore) replaces ASP.NET Core's `:`, e.g. `Jwt__Key` maps to `Jwt:Key`. Environment variables already set on the machine take precedence over `.env`.

`frontend/.env` only contains `VITE_API_URL` (default `http://localhost:5139/api`). Every `VITE_*` variable is embedded into the JavaScript sent to browsers, so **never** put secrets there.

## 4. Run the backend

```powershell
cd backend
dotnet restore
dotnet run
```

On first start the backend automatically:

1. Applies all migrations (creating the database if needed).
2. Seeds departments and services.
3. Seeds accounts from `Seed__*` (when `Seed__Enabled=true`).

Check:

- API: <http://localhost:5139/health> returns `{"status":"ok"}`.
- Swagger (Development only): <http://localhost:5139/swagger>.

## 5. Seed accounts

One account per role, read from `backend/.env`:

```dotenv
Seed__Enabled=true
Seed__SampleData=true           # linked business demo data; repeat runs do not duplicate the batch
Seed__Content=true              # news + health articles, independent of Seed__Enabled
Seed__DefaultPassword=ChangeMe@123
Seed__Admin__Username=admin
Seed__Admin__Email=admin@hospital.vn
Seed__Admin__Password=...       # optional dedicated password
```

| Role | Config prefix | Username in `.env.example` | Landing page |
|---|---|---|---|
| Administrator | `Seed__Admin__*` | `admin` | `/admin` |
| Doctor | `Seed__Doctor__*` | `doctor.nguyen` | `/doctor` |
| Patient | `Seed__Patient__*` | `patient.demo` | `/dashboard` |
| Pharmacist | `Seed__Pharmacist__*` | `pharmacist` | `/pharmacy` |
| Cashier | `Seed__Cashier__*` | `cashier.demo` | `/cashier` |
| Receptionist | `Seed__Receptionist__*` | `receptionist.demo` | `/reception` |
| Nurse | `Seed__Nurse__*` | `nurse.demo` | `/nurse` |
| Lab/imaging technician | `Seed__Technician__*` | `technician.demo` | `/technician` |
| Chief accountant | `Seed__Accountant__*` | `accountant.demo` | `/accounting` |
| HR manager | `Seed__HrManager__*` | `hr.demo` | `/hr` |

Rules:

- An account's password is `Seed__<Role>__Password` if set, otherwise `Seed__DefaultPassword` (minimum 6 characters).
- Remove `Seed__<Role>__Username` to skip that role.
- **Existing accounts keep their password**; the seeder only adds missing roles and profiles. To reset a password, delete the account or change it in the admin UI.

## 6. Run the frontend

```powershell
cd frontend
npm ci
npm run dev
```

Open <http://localhost:5173> and sign in with an account from section 5.

## 7. Verify

```powershell
# Backend unit tests
dotnet test backend.Tests

# Frontend lint + build
cd frontend
npm run lint
npm run build
```

End-to-end test of every workflow (booking, examination, lab, prescription, cashier, pharmacy, accounting, HR) against a throwaway database that is dropped afterwards:

```powershell
pwsh scripts/smoke-test.ps1
```

It needs a local SQL Server with Windows authentication, `sqlcmd`, and `Seed__Enabled=true`. The last line looks like `42 OK, 0 FAIL`.

## 8. Database migrations

```powershell
cd backend
dotnet ef migrations add MigrationName    # after changing models / DbContext
dotnet ef database update                 # apply manually (the backend also applies them on start)
dotnet ef migrations has-pending-model-changes
```

Never edit or delete a migration that has been applied elsewhere. In hand-written migration SQL, only reference columns that may not exist inside `EXEC(...)`: SQL Server resolves column names when compiling the batch.

## 9. Troubleshooting

| Symptom | Cause / fix |
|---|---|
| `Chưa cấu hình ConnectionStrings__DefaultConnection` | `backend/.env` is missing. Copy it from `.env.example` |
| `Jwt__Key phải có ít nhất 32 ký tự` | Generate a new key as in section 3 |
| `Thiếu mật khẩu seed cho ...` | Set `Seed__DefaultPassword` or `Seed__<Role>__Password` |
| `A network-related or instance-specific error` | SQL Server is not running, wrong server name, or TCP/IP disabled |
| CORS error in the browser | `Cors__AllowedOrigins__0` does not match the frontend URL |
| Redirected to `/login` right after signing in | Token expired or `Jwt__Key` changed. Sign in again |
| "Chuyển khoản QR" button disabled | `Sepay__BankCode` and `Sepay__AccountNumber` are empty |
| `The process cannot access the file ... backend.exe` on build | The backend is still running. Stop `dotnet run` first |
