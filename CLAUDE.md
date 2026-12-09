# Hostel Katha Book: working rules

Hostel operations and finance app for hostel owners: hostels, floors, rooms, beds,
hostellers, admissions, billing, payments, expenses and portfolio reports.

## Stack

- Frontend: React 19 + Vite (`frontend/`), plain CSS, Motion, lucide-react.
- Backend: Java 21+, Spring Boot 4 on embedded Tomcat, port 8080 (`backend/`).
- Database: MySQL 8 with Flyway migrations V1 to V14 (`database/`).
- Layer details are in each folder's README.
- Visual design: `frontend/src/theme.css` holds the shared design tokens (colours, surfaces,
  type sizes, radii) for light and dark themes and is imported last in `main.jsx`. Style new
  screens with its `--hkb-*` variables instead of new hard-coded colours, check both themes,
  and keep body text at 12px or larger.

## Rules

1. Read the existing code before changing it; preserve current behaviour unless the
   change is agreed.
2. Explain proposed changes before larger or structural work.
3. Do not install dependencies without approval.
4. Do not overwrite, delete or rewrite existing work, data or history without approval.
5. Database changes are new Flyway migrations; never edit an applied migration.
6. Ownership is always checked on the backend from the token, never trusted from requests.
7. Money shown as collected must come from recorded payments; label estimates clearly.
8. Never put credentials, tokens or real personal data in code, seeds, docs or commits.
9. Follow the checklist in `SECURITY.md` for every change and update its risk register.
10. After changes run `npm run build --prefix frontend` and `mvn -f backend/pom.xml test`
    and report the real results.
11. Work in small, reviewable steps on a feature branch; do not commit or push unless asked.
