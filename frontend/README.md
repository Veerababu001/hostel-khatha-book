# Hostel Katha Book Frontend (Presentation Tier)

Single-page web application built with **React** and **Vite**, forming the presentation tier of the Hostel Katha Book three-tier architecture.

## Architecture

The presentation tier is organized into modular layers:

- **`pages/`**: Primary application views
  - `DashboardPage.jsx`: Portfolio overview, quick stat cards, occupancy & dues panels, and consolidated financial overview.
  - `HostelsPage.jsx`: Portfolio properties grid with inline financial performance overview per hostel.
  - `ExplorerPage.jsx`: Floor-by-floor interactive architectural floor plan, room layouts, bed drawer, and scoped property/room financial ledger.
  - `PaymentsPage.jsx`: Consolidated collections, dues, and operating expenses view.
- **`components/`**: Reusable UI components
  - `layout/`: `Sidebar.jsx`, `Topbar.jsx`, `Breadcrumbs.jsx`
  - `dashboard/`: `StatCard.jsx`, `OccupancyPanel.jsx`, `DuesPanel.jsx`
  - `hostels/`: `HostelCard.jsx`, `HostelGrid.jsx`
  - `explorer/`: `FloorPlan.jsx`, `BedLayout.jsx`, `BedPanel.jsx`
  - `finance/`: `FinancialOverviewSection.jsx`, `HostelFinancialCard.jsx`, `FinanceMetric.jsx`
  - `auth/`: `AuthGate.jsx` (Sign in / Sign up), `OwnerSetup.jsx` (Multi-step owner onboarding wizard)
- **`services/`**:
  - `api.js`: Centralized REST API client for communicating with Spring Boot backend endpoints (`/api/v1/*`), with seamless mock data fallbacks for standalone mode.
- **`data/`**:
  - `hostelData.js`: Hostels, floors, rooms, beds, and tenant admission seed structures.
  - `financialData.js`: Monthly revenue, food expenses, dues, floor and room financial records.

## Financial Overview Behavior

The financial overview is an in-page, native presentation section (replacing the previous pop-up modal launcher):

1. **Home / Overview Page (`DashboardPage`)**: Displays the portfolio-wide revenue, food expenses, total payment dues, net cashflow, and property breakdown inline.
2. **Hostels Page (`HostelsPage`)**: When opened, displays the hostel financial performance overview alongside property cards.
3. **Property & Room Explorer (`ExplorerPage`)**: When opened, displays the property financial snapshot scoped directly to the selected hostel, floor, and room, highlighting room-level dues and collection status.

## Development & Build

From the repository root:

```powershell
# Start Vite development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

Or from the `frontend/` directory:

```powershell
cd frontend
npm run dev
```

During development, requests to `/api` are automatically proxied to the Spring Boot backend at `http://localhost:8080`.

