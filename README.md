# Hostel Katha Book

Hostel operations and finance app for hostel owners: hostels, floors, rooms, beds,
hostellers, admissions, billing, payments, expenses and portfolio reports.

| Layer | Folder | Stack | Details |
|---|---|---|---|
| Web app | `frontend/` | React 19 + Vite | [frontend/README.md](frontend/README.md) |
| API | `backend/` | Java 21, Spring Boot 4 | [backend/README.md](backend/README.md) |
| Database | `database/` | MySQL 8, Flyway migrations | [database/README.md](database/README.md) |

## Run the app

You need Git, JDK 21 or later, Apache Maven, Node.js, MySQL 8 and the Flyway CLI 13.11.1.

1. Get the code:

   ```powershell
   git clone https://github.com/Veerababu001/hostel-khatha-book.git
   cd hostel-khatha-book
   ```

2. Start MySQL, create the database and apply the migrations. Follow
   [database/README.md](database/README.md), which also says where to put the Flyway CLI.
3. Set the backend environment variables (database login and JWT key) described in
   [backend/README.md](backend/README.md), then start the API in the same window:

   ```powershell
   mvn -f backend/pom.xml spring-boot:run
   ```

4. In a second window, start the web app:

   ```powershell
   npm ci --prefix frontend
   npm run dev --prefix frontend
   ```

5. Open <http://localhost:5173> and create an owner account.

Never commit passwords or keys. Optional sample data is described in
[database/seed/README.md](database/seed/README.md).

## Checks

```powershell
npm run build --prefix frontend
mvn -f backend/pom.xml verify
```

## Working rules

See [CLAUDE.md](CLAUDE.md) for the working rules and [SECURITY.md](SECURITY.md) for the security
checklist and risk register.
