# HomeEase — On-Demand Home Service Marketplace

HomeEase is a full-stack, multi-role home services marketplace inspired by Urban Company, Snabbit, and Pronto. It connects **Customers**, **Service Providers**, and **Admins** through a unified Node.js + Express + PostgreSQL backend, a React Native (Expo) mobile app, and a responsive Next.js Admin Dashboard.

---

## Monorepo Structure

```text
homeease/
  backend/          # Node.js + Express + PostgreSQL REST API & Vitest suite
  admin/            # Next.js + Tailwind CSS Admin Dashboard
  mobile/           # React Native + Expo mobile app (Customer & Provider)
  docker-compose.yml
  .env.example
  README.md
  NOTES.md
```

---

## Prerequisites

- **Node.js** 18+ (tested on v23.11.0)
- **npm** 9+
- **PostgreSQL** 14+ (or Docker Desktop to run `docker compose up -d`)
- **Expo Go** app (for testing on a physical device) or iOS Simulator / Android Emulator / Web browser

---

## Environment Variables

Copy `.env.example` to `.env` in `homeease/` (and optionally `homeease/backend/.env` or `homeease/admin/.env.local`):

```env
DATABASE_URL=postgresql://homeease:homeease_secret@localhost:5432/homeease
PORT=4000
NODE_ENV=development
JWT_SECRET=change_this_to_a_long_random_secret_in_production
JWT_EXPIRES_IN=7d
CORS_ORIGIN=http://localhost:3000
NEXT_PUBLIC_API_URL=http://localhost:4000/api
EXPO_PUBLIC_API_URL=http://localhost:4000/api
```

---

## Database Setup, Migration & Seed

1. **Start PostgreSQL** (using Docker Compose or your local PostgreSQL instance):

```bash
cd homeease
docker compose up -d
```

2. **Install backend dependencies, migrate schema, and seed demo data**:

```bash
cd homeease/backend
npm install
npm run db:migrate
npm run db:seed
```

---

## Running the Applications

### 1. Backend API (`http://localhost:4000`)

```bash
cd homeease/backend
npm run dev
```

### 2. Next.js Admin Dashboard (`http://localhost:3000`)

```bash
cd homeease/admin
npm install
npm run dev
```

### 3. React Native Expo Mobile App

```bash
cd homeease/mobile
npm install
npx expo start
```

> **Tip:** When testing on a physical device or Android emulator, set `EXPO_PUBLIC_API_URL` to your machine's LAN IP (e.g., `http://192.168.1.50:4000/api`) or `http://10.0.2.2:4000/api` for Android emulator.

---

## Demo Credentials

| Role | Email | Password | Status |
| :--- | :--- | :--- | :--- |
| **Customer** | `customer@homeease.app` | `Customer123!` | Active |
| **Provider (Approved)** | `provider@homeease.app` | `Provider123!` | Approved |
| **Provider (Pending)** | `pending.provider@homeease.app` | `Provider123!` | Pending Admin Approval |
| **Admin** | `admin@homeease.app` | `Admin123!` | Active |

---

## Automated Backend Tests

The backend includes automated integration tests covering RBAC (`403` enforcement), booking state transition validation (`409`), duplicate/overlapping booking conflict prevention (`409`), and the full Customer → Provider → Review → Admin workflow:

```bash
cd homeease/backend
npm test
```

---

## REST API Endpoints

All endpoints are mounted under both `/api/...` and `/...`:

### Authentication
- `POST /api/auth/register` — Register as `CUSTOMER` or `PROVIDER`
- `POST /api/auth/login` — Authenticate and receive JWT
- `GET /api/auth/me` — Get current authenticated user

### Categories & Services
- `GET /api/categories` — List active service categories
- `POST /api/categories` — Create category *(Admin)*
- `PUT /api/categories/:id` — Update category *(Admin)*
- `DELETE /api/categories/:id` — Delete/deactivate category *(Admin)*
- `GET /api/services?category=&q=` — Browse and search services
- `GET /api/services/:id` — Get service details and recent reviews
- `POST /api/services` — Create service *(Admin)*
- `PUT /api/services/:id` — Update or activate/deactivate service *(Admin)*
- `DELETE /api/services/:id` — Delete/deactivate service *(Admin)*

### Addresses
- `GET /api/addresses` — List customer's saved addresses
- `POST /api/addresses` — Save a new address
- `DELETE /api/addresses/:id` — Delete an address

### Bookings
- `POST /api/bookings` — Create booking *(Customer, prevents duplicate slot)*
- `GET /api/bookings` — List bookings scoped by role
- `GET /api/bookings/:id` — Get booking details
- `PATCH /api/bookings/:id/accept` — Accept `PENDING` booking *(Approved Provider, prevents overlap)*
- `PATCH /api/bookings/:id/reject` — Decline `PENDING` booking *(Approved Provider)*
- `PATCH /api/bookings/:id/start` — Transition `ACCEPTED → IN_PROGRESS` *(Assigned Provider)*
- `PATCH /api/bookings/:id/complete` — Transition `IN_PROGRESS → COMPLETED` *(Assigned Provider)*
- `PATCH /api/bookings/:id/cancel` — Cancel booking *(Customer only when `PENDING`; Admin for any non-completed)*

### Reviews
- `POST /api/reviews` — Submit 1–5 star review *(Customer, only for `COMPLETED` bookings, max 1 per booking)*
- `GET /api/reviews` — List reviews (`?service_id=&provider_id=`)

### Provider & Admin
- `GET /api/provider/stats` — Provider job counts & informational earnings summary
- `GET /api/admin/dashboard` — KPIs, category/status chart data, and recent bookings
- `GET /api/admin/users` — List customers
- `GET /api/admin/providers` — List providers with job/rating metrics
- `PATCH /api/admin/providers/:id/approve` — Approve provider
- `PATCH /api/admin/providers/:id/suspend` — Suspend provider
- `PATCH /api/admin/bookings/:id/reassign` — Reassign booking to an approved provider *(checks slot conflicts)*
