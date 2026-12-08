# Deployment: Docker, CI/CD, production

[Tiếng Việt](DEPLOYMENT.vi.md) · [Setup](SETUP.en.md) · [Workflows](WORKFLOWS.en.md) · [README](../README.en.md)

## Architecture with Docker

```text
Browser ──HTTP(S)──> frontend (nginx :80)
                       ├── /            → React SPA (static files)
                       ├── /api/        → backend:8080
                       ├── /hubs/       → backend:8080 (SignalR, WebSocket)
                       ├── /uploads/    → backend:8080 (avatars)
                       └── /health      → backend:8080
                     backend (ASP.NET Core :8080) ──> db (SQL Server :1433)
```

- Only the `frontend` container publishes a port (`HTTP_PORT`, default 8080). Backend and SQL Server stay on Docker's internal network.
- The frontend calls the API through the relative path `/api`, so everything shares one origin and CORS is not involved.
- Data lives in named volumes: `mssql-data` (database), `uploads` (avatars), and `clinical-results` (private lab images).

| File | Purpose |
|---|---|
| `backend/Dockerfile` | Builds and publishes .NET 10, runs as a non-root user |
| `frontend/Dockerfile` | Builds Vite, serves with nginx |
| `frontend/nginx.conf` | SPA fallback and proxying of `/api`, `/hubs`, `/uploads`, `/health` |
| `docker-compose.yml` | The `db`, `backend` and `frontend` services |
| `.env.example` (repo root) | Template for docker compose configuration |

## Quick deploy: Render + Vercel

The sample configurations are in `deploy/render.yaml`, `deploy/vercel.json`, and `deploy/docker-compose.prod.yml`. The backend requires SQL Server, so provide an external SQL Server reachable from Render; the Blueprint does not create a database.

1. Create a Vercel project from the repository, set **Root Directory** to `frontend`, and note its assigned domain. Vercel reads `frontend/vercel.json` from the project root; the copy in `deploy/` is kept as a matching reference.
2. Create a Render Blueprint from the same repository and select `deploy/render.yaml`. Enter the SQL Server connection string, a `Jwt__Key` (at least 32 characters), the Vercel domain for `Cors__AllowedOrigins__0`, and the admin seed details. `Seed__Enabled` is on to create the initial admin account; turn it off in Render after signing in and changing the password.
3. Add `VITE_API_URL=https://<service-name>.onrender.com/api` to the Vercel Production environment, then redeploy.
4. Set Render's `Cors__AllowedOrigins__0` to the exact Vercel origin (for example `https://healhub.vercel.app`, without a trailing slash), then check `https://<service-name>.onrender.com/health`.

Render Free may spin down an idle service, and its filesystem is not persistent across deploys. Store uploaded images externally or configure a suitable persistent disk; keep SQL Server data in a database service with its own backups.

### Self-host with Docker Compose production

Create a root `.env` from the sample, set `MSSQL_SA_PASSWORD`, `Jwt__Key`, and the required seed/CORS settings, then run:

```powershell
docker compose --env-file .env -f deploy/docker-compose.prod.yml up -d --build
```

On a server, set published `BACKEND_IMAGE` and `FRONTEND_IMAGE` values in `.env`, then run `docker compose --env-file .env -f deploy/docker-compose.prod.yml pull` and `up -d`. SQL Server defaults to `Express` in this production config; only the frontend publishes a host port, and database/uploads are stored in named volumes.

## 1. Run with Docker on a local machine

Requires Docker Desktop (or Docker Engine) with Compose v2.

```powershell
Copy-Item .env.example .env      # macOS/Linux: cp .env.example .env
```

Edit the root `.env`. At minimum:

- `MSSQL_SA_PASSWORD`: at least 8 characters with upper case, lower case, digits and symbols (SQL Server rejects weak passwords).
- `Jwt__Key`: random string, at least 32 characters.
- `Cors__AllowedOrigins__0=http://localhost:8080`.
- `Seed__Enabled=true`, `Seed__SampleData=true`, `Seed__Content=true`, plus the `Seed__<Role>__*` entries if you want an account for every role (copy them from `backend/.env.example`).

```powershell
docker compose up -d --build
docker compose logs -f backend   # wait for "Database migration and seed completed successfully."
```

Open <http://localhost:8080>. Health check: <http://localhost:8080/health>.

Common commands:

```powershell
docker compose ps
docker compose logs --tail=200 backend
docker compose restart backend          # after editing .env
docker compose down                     # stop, keep data
docker compose down -v                  # stop and DELETE the database, avatars, and private lab images
```

## 2. CI (`.github/workflows/ci.yml`)

Runs on every pull request and on pushes to `main`/`master`:

| Job | What it does |
|---|---|
| Backend build & test | `dotnet build` and `dotnet test backend.Tests`, uploads `.trx` results |
| Frontend lint & build | `npm ci`, `npm run lint`, `npm run build` |
| Docker images build | Builds both images (no push) and validates `docker-compose.yml` |

Enable branch protection on `main` and require these three jobs before merging.

## 3. CD (`.github/workflows/cd.yml`)

Runs on pushes to `main`, on `v*` tags, or manually (`workflow_dispatch`):

1. Builds and pushes images to GitHub Container Registry:
   - `ghcr.io/<owner>/healhub-backend:sha-xxxxxxx` (plus `latest` on `main`, and `1.2.3` for tag `v1.2.3`).
   - `ghcr.io/<owner>/healhub-frontend:...` (same tags).
2. When the `DEPLOY_HOST` variable is set, it connects over SSH, copies `docker-compose.yml`, pulls the images for that commit, runs `docker compose up -d` and checks `/health`. A failed health check fails the job and prints the backend logs.

Configure under **Settings → Secrets and variables → Actions**:

| Kind | Name | Example / description |
|---|---|---|
| Variable | `DEPLOY_HOST` | `203.0.113.10` or `healhub.example.com`. If unset, images are only built and pushed |
| Variable | `DEPLOY_USER` | `deploy` |
| Variable | `DEPLOY_PATH` | `/opt/healhub` |
| Variable | `DEPLOY_PORT` | `22` (optional) |
| Variable | `GHCR_USER` | GitHub account that owns `GHCR_READ_TOKEN` (optional, defaults to the pusher) |
| Secret | `DEPLOY_SSH_KEY` | SSH private key of the deploy user |
| Secret | `GHCR_READ_TOKEN` | Personal access token with `read:packages`, used by the server to pull images. Leave empty if the packages are public |

The HTTP port comes from `HTTP_PORT` in the server `.env`; the CD health check reads the actual port with `docker compose port frontend 80`.

The `deploy` job uses the `production` environment. You can require approval in **Settings → Environments → production → Required reviewers**.

## 4. Prepare a production server

Example on Ubuntu 22.04/24.04:

```bash
# 1. Docker Engine + Compose plugin
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker deploy           # the deploy user

# 2. Deployment directory
sudo mkdir -p /opt/healhub && sudo chown deploy:deploy /opt/healhub
cd /opt/healhub
# Copy .env.example from the repository here and rename it to .env
nano .env
```

In the server `.env`:

- `BACKEND_IMAGE=ghcr.io/<owner>/healhub-backend:latest` and `FRONTEND_IMAGE=ghcr.io/<owner>/healhub-frontend:latest`. On deploy, CD writes the commit tag into these two lines of `.env`, so a later manual `docker compose up -d` keeps the deployed version.
- `ASPNETCORE_ENVIRONMENT=Production`.
- `MSSQL_SA_PASSWORD`, `Jwt__Key`: strong values generated for production only.
- `MSSQL_PID`: `Express` (free, 10 GB limit), or `Standard`/`Enterprise` with a license. The `Developer` edition must not be used in production.
- `Cors__AllowedOrigins__0=https://<domain>`.
- Real `Sepay__*` values if QR transfers are used.
- First seed: `Seed__Enabled=true`, `Seed__SampleData=false`, `Seed__Content=true`, only `Seed__Admin__*` with a strong password. After signing in and changing the password, set `Seed__Enabled=false`; `Seed__Content=true` continues adding sample content on later deploys.

First manual deployment (CD handles it afterwards):

```bash
echo "<GHCR_READ_TOKEN>" | docker login ghcr.io -u <github-user> --password-stdin
docker compose pull
docker compose up -d
curl -fsS http://localhost:8080/health
```

### HTTPS

The frontend container only serves HTTP. Put a TLS reverse proxy in front, for example Caddy (automatic Let's Encrypt certificates):

```caddyfile
# /etc/caddy/Caddyfile
healhub.example.com {
    reverse_proxy localhost:8080
}
```

Or nginx with certbot, forwarding to `http://localhost:8080` and keeping the `Upgrade`/`Connection` headers for WebSockets. The backend reads `X-Forwarded-Proto`, so URLs and redirects use `https` correctly.

## 5. SePay webhook

1. On <https://my.sepay.vn>, link the receiving bank account.
2. Fill in `Sepay__BankCode`, `Sepay__AccountNumber`, `Sepay__AccountName` in `.env`.
3. Create a webhook: event **Money in**, URL `https://<domain>/api/payments/sepay/webhook`, security **API Key**. Put the key in `Sepay__WebhookApiKey`.
4. Run `docker compose up -d` to reload the configuration, then press **Send test** on SePay.

On a local machine SePay cannot reach `localhost`. Use a public tunnel (for example `ngrok http 8080`) and register that URL. Without a webhook, cashiers can still confirm transfers manually.

## 6. JWT key rotation

The backend signs tokens with `Jwt__Key` and still accepts tokens signed with `Jwt__PreviousKeys__0`, `__1`... Each token carries a `kid` so the right key is used.

Scheduled rotation (users stay signed in):

1. Generate a new key: `openssl rand -base64 48`.
2. Move the current `Jwt__Key` to `Jwt__PreviousKeys__0`, put the new key in `Jwt__Key`.
3. `docker compose up -d backend`.
4. After at least `Jwt__ExpireMinutes` minutes (default 60), remove `Jwt__PreviousKeys__0` and repeat step 3.

If a key leaks: replace `Jwt__Key` only, **without** keeping the old key. All existing tokens are invalidated immediately.

## 7. Backup and restore

```bash
# Database backup inside the db container's volume
docker compose exec db sh -c '/opt/mssql-tools18/bin/sqlcmd -C -S localhost -U sa -P "$MSSQL_SA_PASSWORD" \
  -Q "BACKUP DATABASE [HospitalDb] TO DISK = N''/var/opt/mssql/backup/HospitalDb.bak'' WITH INIT, COMPRESSION"'
docker compose cp db:/var/opt/mssql/backup/HospitalDb.bak ./HospitalDb-$(date +%F).bak

# Uploaded images
docker run --rm -v healhub_uploads:/data -v "$PWD":/backup alpine tar czf /backup/uploads-$(date +%F).tgz -C /data .

# Private lab result images
docker run --rm -v healhub_clinical-results:/data -v "$PWD":/backup alpine tar czf /backup/clinical-results-$(date +%F).tgz -C /data .
```

`BACKUP` needs the `/var/opt/mssql/backup` directory. Create it once: `docker compose exec db mkdir -p /var/opt/mssql/backup`.

Restore: stop the backend (`docker compose stop backend`), run `RESTORE DATABASE ... WITH REPLACE`, then `docker compose start backend`. Always rehearse restores on a copy first. Schedule a daily backup with cron and copy the files off the server.

## 8. Updates and rollback

- Update: merge into `main`; CD builds and deploys. Migrations run when the backend starts.
- Rollback: on the server set `BACKEND_IMAGE`/`FRONTEND_IMAGE` to an older `sha-...` tag and run `docker compose up -d`. If the newer version already applied schema-changing migrations, restore the database from the backup taken before the update.

## 9. Go-live checklist

- [ ] The server `.env` has mode `600` and is not in git.
- [ ] `Jwt__Key`, `MSSQL_SA_PASSWORD`, `Sepay__WebhookApiKey` are production-only values.
- [ ] `Seed__Enabled=false` after the first start; the admin password has been changed.
- [ ] HTTPS works; `Cors__AllowedOrigins__0` matches the domain.
- [ ] A database backup and restore has been tested.
- [ ] Port 1433 (SQL Server) is not exposed to the Internet.
- [ ] SePay webhook **Send test** succeeds.
