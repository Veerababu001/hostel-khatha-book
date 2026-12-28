# Hostel Katha Book

Hostel operations and finance app for hostel owners: hostels, floors, rooms, beds,
hostellers, admissions, billing, payments, expenses and portfolio reports.

| Layer | Folder | Stack | Details |
|---|---|---|---|
| Web app | `frontend/` | React 19 + Vite | [frontend/README.md](frontend/README.md) |
| API | `backend/` | Java 21, Spring Boot 4 | [backend/README.md](backend/README.md) |
| Database | `database/` | MySQL 8, Flyway migrations | [database/README.md](database/README.md) |

## Branches

| Branch | Purpose |
|---|---|
| `main` | Released code. |
| `develop` | All three layers together. **Test from this branch.** |
| `feature/frontend`, `feature/backend`, `feature/database-migrations` | Work on one layer. Merged into `develop` with a pull request. |

## Run the whole app (for testing)

You need [Docker Desktop](https://www.docker.com/products/docker-desktop/) and Git. Nothing else
(no Java, Node or MySQL) has to be installed.

1. Get the code and switch to `develop`:

   ```powershell
   git clone https://github.com/Veerababu001/hostel-khatha-book.git
   cd hostel-khatha-book
   git checkout develop
   ```

2. Create your private settings file. Copy `.env.example` to `.env`, then fill in the three
   values. The two database passwords can be any long random text. For
   `APP_JWT_SECRET_BASE64`, generate 32 random bytes in PowerShell:

   ```powershell
   Copy-Item .env.example .env
   $bytes = New-Object byte[] 32
   [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
   [Convert]::ToBase64String($bytes)
   ```

   `.env` is ignored by Git. Never commit it.

3. Start everything:

   ```powershell
   docker compose up --build
   ```

   The first start downloads and builds images and takes several minutes. MySQL starts,
   Flyway applies the migrations, then the API and the web app start.

4. Open <http://localhost:4173> and create an owner account.

| Service | Address |
|---|---|
| Web app | <http://localhost:4173> |
| API | <http://localhost:8080/api/v1> |
| MySQL | `localhost:3306`, database `hostel_katha_book_dev`, user `hkb_app` |

Stop with `Ctrl+C`, or `docker compose down`. Data stays in a Docker volume between runs;
`docker compose down -v` deletes it and starts from an empty database next time.
Optional sample data is described in [database/seed/README.md](database/seed/README.md).

### Using the published images instead of building

Every push to `develop` or `main` publishes images to this repository's private GitHub
Container Registry. Signed in with a GitHub token that has `read:packages`:

```powershell
docker login ghcr.io -u <your-github-username>
docker compose pull backend frontend
docker compose up
```

## CI/CD

`.github/workflows/ci-cd.yml` runs on every push to `develop` and `main`, and on every pull
request into them:

1. **Frontend build:** `npm ci`, `npm audit`, `npm run build`.
2. **Backend tests:** `mvn verify` (unit and integration tests, H2 test database).
3. **Database migrations:** checks V1, V2, ... are in sequence, applies them to a fresh MySQL 8
   with Flyway and runs `database/tests/smoke_test.sql`.
4. **Whole app:** starts the stack with `docker compose` and checks that the API rejects
   unsigned requests and the web app is served with its security headers.
5. **Publish (pushes only):** builds the backend and frontend images and pushes them to
   `ghcr.io`, tagged with the branch name and the commit.

## Working rules

See [CLAUDE.md](CLAUDE.md) for the working rules and [SECURITY.md](SECURITY.md) for the security
checklist and risk register.
