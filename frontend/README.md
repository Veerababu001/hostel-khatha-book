# Frontend

The React/Vite frontend reads and writes live data through the Spring Boot API. It does not include demo records or an offline sample-data fallback. The API URL defaults to `http://localhost:8080/api/v1`; set `VITE_API_URL` before starting Vite to use another backend URL.

## Run locally

1. Start MySQL and apply the database migrations as described in the repository's [database README](../database/README.md).
2. Configure and start the backend as described in [backend README](../backend/README.md). It should be available at `http://localhost:8080`.
3. In a separate PowerShell window, from the repository root, start the frontend:

   ```powershell
   npm run dev --prefix frontend
   ```

4. Open `http://localhost:5173`, create an owner account, and sign in. The account and all records are stored by the backend database.

Vite's dependencies are declared in `frontend/package.json`. If they are not installed yet, run `npm install --prefix frontend` once. To build the production bundle from the repository root, run `npm run build --prefix frontend`.

## Automated checks

The frontend currently defines `dev`, `build`, and `preview` scripts only. It has no unit-test runner, browser-test runner, or lint script yet. Run the production build check with:

```powershell
npm run build --prefix frontend
```

## Manual end-to-end testing

Use an account and database intended for development. The browser's Network tab should show `/api/v1` requests to the backend; authenticated requests include a bearer token. No hostels or people are invented by the frontend.

1. **Authentication:** Register with a name, unique email, international phone number (for example `+919876500001`), and password of at least 10 characters. Sign out and sign back in. Reload and verify the session is restored. Try a wrong password and confirm the API error is shown.
2. **Hostel and occupancy:** Add a hostel, open **Rooms & beds**, add a room, then add one or more beds. Verify the hostel selector, room list, and overview reflect the server's data. Confirm an account with no hostel shows an empty state rather than example rows.
3. **Hostellers and admissions:** From **Hostellers**, add a hosteller with a valid international phone number, choose a hostel and an available bed, and complete the joining and fee details in the same form. Verify the hosteller appears in the table and occupancy updates after reload. Check the hosteller out and verify the admission state updates.
4. **Finance and overview:** Record an expense and check the expense list and summary. For an active admission, issue a billing cycle, record a payment no greater than the outstanding balance, and verify its balance changes. Switch the overview among turnover, expenses, profit, and bed occupancy, and confirm the chart, reporting period, category selector, and bottom insights remain stable.
5. **Imports:** On My Hostels, preview a spreadsheet and a clear room-register photo. Correct the hostel, floor, room, expense, and bed details before confirming. On Hostellers, preview spreadsheet/photo data, review the extracted rows, then confirm.
6. **Errors and access:** Stop the backend and refresh to check that the connection error is visible. Restart it and refresh. Sign out, then verify protected API calls are not accessible without signing in.

The frontend provides hostel creation and structure imports, room and bed management, hosteller import, admission/check-out, billing/payment, expenses, settings, occupancy, and portfolio reporting. It reads current records from the authenticated backend; use the optional database seed only when you specifically want development data.
