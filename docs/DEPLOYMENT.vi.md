# Triển khai: Docker, CI/CD, production

[English](DEPLOYMENT.en.md) · [Cài đặt](SETUP.vi.md) · [Luồng nghiệp vụ](WORKFLOWS.vi.md) · [README](../README.md)

## Kiến trúc khi chạy bằng Docker

```text
Trình duyệt ──HTTP(S)──> frontend (nginx :80)
                           ├── /            → React SPA (file tĩnh)
                           ├── /api/        → backend:8080
                           ├── /hubs/       → backend:8080 (SignalR, WebSocket)
                           ├── /uploads/    → backend:8080 (ảnh đại diện)
                           └── /health      → backend:8080
                         backend (ASP.NET Core :8080) ──> db (SQL Server :1433)
```

- Chỉ container `frontend` mở cổng ra ngoài (`HTTP_PORT`, mặc định 8080). Backend và SQL Server chỉ nằm trong mạng nội bộ của Docker.
- Frontend gọi API bằng đường dẫn tương đối `/api`, nên chạy chung một domain và không cần CORS.
- Dữ liệu được giữ trong các volume: `mssql-data` (database), `uploads` (ảnh đại diện) và `clinical-results` (ảnh xét nghiệm riêng tư).

| File | Vai trò |
|---|---|
| `backend/Dockerfile` | Build và publish .NET 10, chạy bằng user không phải root |
| `frontend/Dockerfile` | Build Vite, phục vụ bằng nginx |
| `frontend/nginx.conf` | SPA fallback và proxy `/api`, `/hubs`, `/uploads`, `/health` |
| `docker-compose.yml` | Ba dịch vụ `db`, `backend`, `frontend` |
| `.env.example` (thư mục gốc) | Mẫu cấu hình cho docker compose |

## Deploy nhanh: Render + Vercel

Các cấu hình mẫu nằm trong `deploy/render.yaml`, `deploy/vercel.json` và `deploy/docker-compose.prod.yml`. Backend dùng SQL Server, vì vậy Render cần một SQL Server bên ngoài có thể truy cập; blueprint không tạo database.

1. Tạo project Vercel từ repository, đặt **Root Directory** là `frontend` và ghi lại domain được cấp. Vercel đọc cấu hình `frontend/vercel.json` tại thư mục gốc project; file trong `deploy/` là bản tham chiếu đồng bộ.
2. Tạo Blueprint trên Render từ cùng repository và chọn file cấu hình `deploy/render.yaml`. Nhập connection string SQL Server, `Jwt__Key` (ít nhất 32 ký tự), domain Vercel vào `Cors__AllowedOrigins__0`, và thông tin admin seed. `Seed__Enabled` đang bật để tạo tài khoản admin lần đầu; sau khi đăng nhập và đổi mật khẩu, tắt biến này trên Render.
3. Trong Vercel, thêm biến môi trường `VITE_API_URL=https://<ten-service>.onrender.com/api` cho Production rồi deploy lại.
4. Cập nhật `Cors__AllowedOrigins__0` trên Render thành origin Vercel chính xác (ví dụ `https://healhub.vercel.app`, không có dấu `/` cuối), rồi kiểm tra `https://<ten-service>.onrender.com/health`.

Render Free có thể đưa service vào trạng thái ngủ khi không có truy cập và filesystem không lưu bền qua lần deploy. Ảnh tải lên cần lưu trữ ngoài hoặc cấu hình persistent disk phù hợp; dữ liệu SQL Server phải dùng dịch vụ database có backup riêng.

### Tự host bằng Docker Compose production

Tạo `.env` ở thư mục gốc từ mẫu, đặt `MSSQL_SA_PASSWORD`, `Jwt__Key` và các cấu hình seed/CORS cần thiết, sau đó chạy:

```powershell
docker compose --env-file .env -f deploy/docker-compose.prod.yml up -d --build
```

Trên server dùng image đã publish, đặt `BACKEND_IMAGE` và `FRONTEND_IMAGE` trong `.env`, rồi chạy `docker compose --env-file .env -f deploy/docker-compose.prod.yml pull` và `up -d`. SQL Server dùng `Express` mặc định trong cấu hình production; chỉ frontend mở cổng ra host và dữ liệu database/ảnh được giữ trong named volumes.

## 1. Chạy bằng Docker trên máy cá nhân

Yêu cầu: Docker Desktop (hoặc Docker Engine) có Compose v2.

```powershell
Copy-Item .env.example .env      # macOS/Linux: cp .env.example .env
```

Sửa `.env` ở thư mục gốc. Tối thiểu cần:

- `MSSQL_SA_PASSWORD`: tối thiểu 8 ký tự, gồm chữ hoa, chữ thường, số và ký tự đặc biệt (SQL Server từ chối mật khẩu yếu).
- `Jwt__Key`: chuỗi ngẫu nhiên tối thiểu 32 ký tự.
- `Cors__AllowedOrigins__0=http://localhost:8080`.
- `Seed__Enabled=true`, `Seed__SampleData=true`, `Seed__Content=true`, và các `Seed__<Role>__*` nếu muốn có tài khoản cho đủ vai trò (chép từ `backend/.env.example`).

```powershell
docker compose up -d --build
docker compose logs -f backend   # chờ dòng "Database migration and seed completed successfully."
```

Mở <http://localhost:8080>. Kiểm tra trạng thái: <http://localhost:8080/health>.

Lệnh thường dùng:

```powershell
docker compose ps
docker compose logs --tail=200 backend
docker compose restart backend          # sau khi sửa .env
docker compose down                     # dừng, giữ dữ liệu
docker compose down -v                  # dừng và XÓA database + ảnh đại diện + ảnh xét nghiệm
```

## 2. CI (`.github/workflows/ci.yml`)

Chạy trên mọi pull request và mỗi lần push lên `main`/`master`:

| Job | Nội dung |
|---|---|
| Backend build & test | `dotnet build` và `dotnet test backend.Tests`, lưu kết quả `.trx` |
| Frontend lint & build | `npm ci`, `npm run lint`, `npm run build` |
| Docker images build | Build cả hai image (không push) và kiểm tra `docker-compose.yml` |

Nên bật branch protection cho `main`, yêu cầu ba job này phải qua trước khi merge.

## 3. CD (`.github/workflows/cd.yml`)

Chạy khi push lên `main`, khi tạo tag `v*`, hoặc khi chạy tay (`workflow_dispatch`):

1. Build và push image lên GitHub Container Registry:
   - `ghcr.io/<owner>/healhub-backend:sha-xxxxxxx` (thêm tag `latest` trên `main`, và `1.2.3` với tag `v1.2.3`).
   - `ghcr.io/<owner>/healhub-frontend:...` (tag tương tự).
2. Nếu có biến `DEPLOY_HOST`, workflow SSH vào server, chép `docker-compose.yml`, pull đúng image theo commit, chạy `docker compose up -d` rồi kiểm tra `/health`. Health check thất bại thì job báo lỗi và in log backend.

Cấu hình trong **Settings → Secrets and variables → Actions**:

| Loại | Tên | Ví dụ / mô tả |
|---|---|---|
| Variable | `DEPLOY_HOST` | `203.0.113.10` hoặc `healhub.example.com`. Không đặt thì chỉ build và push image |
| Variable | `DEPLOY_USER` | `deploy` |
| Variable | `DEPLOY_PATH` | `/opt/healhub` |
| Variable | `DEPLOY_PORT` | `22` (không bắt buộc) |
| Variable | `GHCR_USER` | Tài khoản GitHub sở hữu `GHCR_READ_TOKEN` (không bắt buộc, mặc định người push) |
| Secret | `DEPLOY_SSH_KEY` | Private key SSH của user deploy |
| Secret | `GHCR_READ_TOKEN` | Personal access token có quyền `read:packages`, để server pull image. Bỏ trống nếu package để public |

Cổng HTTP dùng `HTTP_PORT` trong `.env` trên server; health check của CD tự đọc cổng thực tế bằng `docker compose port frontend 80`.

Job `deploy` dùng environment `production`. Có thể yêu cầu người duyệt trong **Settings → Environments → production → Required reviewers**.

## 4. Chuẩn bị server production

Ví dụ trên Ubuntu 22.04/24.04:

```bash
# 1. Docker Engine + Compose plugin
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker deploy           # user chạy deploy

# 2. Thư mục triển khai
sudo mkdir -p /opt/healhub && sudo chown deploy:deploy /opt/healhub
cd /opt/healhub
# Chép .env.example từ repo về đây rồi đổi tên thành .env
nano .env
```

Trong `.env` trên server:

- `BACKEND_IMAGE=ghcr.io/<owner>/healhub-backend:latest` và `FRONTEND_IMAGE=ghcr.io/<owner>/healhub-frontend:latest`. Khi deploy, CD ghi tag theo commit vào hai dòng này trong `.env`, nên `docker compose up -d` chạy tay sau đó vẫn dùng đúng bản đã deploy.
- `ASPNETCORE_ENVIRONMENT=Production`.
- `MSSQL_SA_PASSWORD`, `Jwt__Key`: giá trị mạnh, sinh riêng cho production.
- `MSSQL_PID`: `Express` (miễn phí, giới hạn 10 GB), hoặc `Standard`/`Enterprise` nếu có license. Bản `Developer` không được dùng cho môi trường production.
- `Cors__AllowedOrigins__0=https://<domain>`.
- `Sepay__*` thật nếu dùng chuyển khoản QR.
- Seed lần đầu: `Seed__Enabled=true`, `Seed__SampleData=false`, `Seed__Content=true`, chỉ khai báo `Seed__Admin__*` với mật khẩu mạnh. Sau khi đăng nhập và đổi mật khẩu, đặt `Seed__Enabled=false`; `Seed__Content=true` vẫn tự bổ sung nội dung mẫu ở các lần deploy sau.

Triển khai tay lần đầu (sau đó CD tự làm):

```bash
echo "<GHCR_READ_TOKEN>" | docker login ghcr.io -u <github-user> --password-stdin
docker compose pull
docker compose up -d
curl -fsS http://localhost:8080/health
```

### HTTPS

Container frontend chỉ phục vụ HTTP. Đặt một reverse proxy có TLS phía trước, ví dụ Caddy (tự lấy chứng chỉ Let's Encrypt):

```caddyfile
# /etc/caddy/Caddyfile
healhub.example.com {
    reverse_proxy localhost:8080
}
```

Hoặc nginx với certbot, chuyển tiếp tới `http://localhost:8080` và giữ các header `Upgrade`/`Connection` cho WebSocket. Backend đọc `X-Forwarded-Proto`, nên đường dẫn và redirect sẽ dùng đúng `https`.

## 5. Webhook SePay

1. Trên <https://my.sepay.vn>, liên kết tài khoản ngân hàng nhận tiền.
2. Điền `Sepay__BankCode`, `Sepay__AccountNumber`, `Sepay__AccountName` trong `.env`.
3. Tạo webhook: sự kiện **Có tiền vào**, URL `https://<domain>/api/payments/sepay/webhook`, bảo mật **API Key**. Điền key vào `Sepay__WebhookApiKey`.
4. `docker compose up -d` để nạp lại cấu hình, rồi bấm **Gửi thử** trên SePay.

Khi chạy trên máy cá nhân, SePay không gọi được `localhost`. Dùng đường hầm công khai (ví dụ `ngrok http 8080`) và khai báo URL đó cho webhook. Nếu chưa có webhook, thu ngân vẫn xác nhận chuyển khoản thủ công được.

## 6. Xoay khóa JWT

Backend ký token bằng `Jwt__Key` và vẫn chấp nhận token ký bằng `Jwt__PreviousKeys__0`, `__1`... Mỗi token mang `kid` để chọn đúng khóa.

Xoay định kỳ (người dùng không bị đăng xuất):

1. Tạo khóa mới: `openssl rand -base64 48`.
2. Chép `Jwt__Key` hiện tại sang `Jwt__PreviousKeys__0`, đặt khóa mới vào `Jwt__Key`.
3. `docker compose up -d backend`.
4. Sau ít nhất `Jwt__ExpireMinutes` phút (mặc định 60), xóa `Jwt__PreviousKeys__0` và chạy lại lệnh ở bước 3.

Khi khóa bị lộ: chỉ đổi `Jwt__Key`, **không** giữ khóa cũ. Mọi token cũ mất hiệu lực ngay.

## 7. Sao lưu và khôi phục

```bash
# Sao lưu database ra volume của container db
docker compose exec db sh -c '/opt/mssql-tools18/bin/sqlcmd -C -S localhost -U sa -P "$MSSQL_SA_PASSWORD" \
  -Q "BACKUP DATABASE [HospitalDb] TO DISK = N''/var/opt/mssql/backup/HospitalDb.bak'' WITH INIT, COMPRESSION"'
docker compose cp db:/var/opt/mssql/backup/HospitalDb.bak ./HospitalDb-$(date +%F).bak

# Sao lưu ảnh upload
docker run --rm -v healhub_uploads:/data -v "$PWD":/backup alpine tar czf /backup/uploads-$(date +%F).tgz -C /data .

# Sao lưu ảnh xét nghiệm riêng tư
docker run --rm -v healhub_clinical-results:/data -v "$PWD":/backup alpine tar czf /backup/clinical-results-$(date +%F).tgz -C /data .
```

Lệnh `BACKUP` cần thư mục `/var/opt/mssql/backup` đã tồn tại. Chạy một lần: `docker compose exec db mkdir -p /var/opt/mssql/backup`.

Khôi phục: dừng backend (`docker compose stop backend`), `RESTORE DATABASE ... WITH REPLACE`, rồi `docker compose start backend`. Luôn thử khôi phục trên một bản sao trước. Nên đặt cron chạy sao lưu hằng ngày và chép file ra ngoài server.

## 8. Cập nhật và rollback

- Cập nhật: merge vào `main`, CD tự build và deploy. Migration được áp dụng khi backend khởi động.
- Rollback: trên server đặt `BACKEND_IMAGE`/`FRONTEND_IMAGE` về tag `sha-...` cũ, rồi `docker compose up -d`. Nếu bản mới đã áp dụng migration làm đổi schema, cần khôi phục database từ bản sao lưu trước khi cập nhật.

## 9. Danh sách kiểm tra trước khi go-live

- [ ] `.env` trên server có quyền `600` và không nằm trong git.
- [ ] `Jwt__Key`, `MSSQL_SA_PASSWORD`, `Sepay__WebhookApiKey` là giá trị riêng của production.
- [ ] `Seed__Enabled=false` sau lần khởi tạo đầu; mật khẩu admin đã đổi.
- [ ] HTTPS hoạt động; `Cors__AllowedOrigins__0` đúng domain.
- [ ] Đã thử sao lưu và khôi phục database.
- [ ] Cổng 1433 (SQL Server) không mở ra Internet.
- [ ] Webhook SePay **Gửi thử** thành công.
