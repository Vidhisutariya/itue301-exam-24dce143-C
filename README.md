# MediSlot – Clinic Appointment Booking System

**Course:** ITUE301 – Advanced Web Development Frameworks (Set B)  
**Institution:** DEPSTAR, CHARUSAT  
**Student:** `24dce143` · Batch `C`

MediSlot is a full-stack clinic appointment booking platform built with **React (Vite)**, **Express.js**, and **MongoDB (Mongoose)**. Patients can register, sign in, browse doctors with live video-discount calculation, book non-overlapping time slots, filter and cancel appointments, while doctors manage availability and advance visit status.

---

## Project Structure

```text
itue301-exam-24dce143-C/
├── .env.example
├── .gitignore
├── README.md
├── evidence/
│   ├── 01-production-build-output.png
│   ├── 02-dist-assets-folder.png
│   ├── 03-react-lazy-and-dynamic-import.png
│   ├── 04-get-doctors-cache-miss-hit.png        # Live HTTP verification (not Postman GUI)
│   ├── 05-patch-doctor-cache-invalidation.png   # Live HTTP verification (not Postman GUI)
│   ├── 06-post-appointment-201.png              # Live HTTP verification (not Postman GUI)
│   └── 07-async-reminder-event.png
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── server.js
│   ├── seed.js
│   ├── events/appointmentEvents.js
│   ├── listeners/reminderListener.js
│   ├── middleware/
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   ├── errorHandler.js
│   │   ├── notFoundHandler.js
│   │   ├── requestLogger.js
│   │   └── validateAppointment.js
│   ├── models/
│   │   ├── Appointment.js
│   │   ├── Doctor.js
│   │   └── User.js
│   ├── routes/
│   │   ├── appointmentRoutes.js
│   │   ├── authRoutes.js
│   │   └── doctorRoutes.js
│   └── utils/cache.js
└── frontend/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── main.jsx
        ├── index.css
        ├── api/client.js
        ├── context/AuthContext.jsx
        ├── components/
        │   ├── AppointmentCard.jsx
        │   ├── NavBar.jsx
        │   └── ProtectedRoute.jsx
        └── pages/
            ├── BookAppointmentPage.jsx
            ├── DoctorPanel.jsx
            ├── LoginPage.jsx
            └── MyAppointmentsPage.jsx
```

---

## Setup & Run Instructions

### 1. MongoDB & Environment Setup

1. Create a MongoDB Atlas cluster (or start a local MongoDB server) and obtain your connection URI.
2. Copy `backend/.env.example` to `backend/.env` and configure:
   ```env
   PORT=5000
   MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/medislot?retryWrites=true&w=majority
   JWT_SECRET=replace_with_a_strong_secret_key
   ```
3. Copy `frontend/.env.example` to `frontend/.env`:
   ```env
   VITE_API_URL=http://localhost:5000/api/v1
   ```

### 2. Backend Setup & Seeding

```bash
cd backend
npm install
npm run seed
npm start        # or: node server.js
```

**Seeded Test Accounts & Doctors:**
- **Patient:** `patient@medislot.com` / `patient123` (role: `patient`)
- **Doctor:** `doctor@medislot.com` / `doctor123` (role: `doctor`)
- **Doctors:** 4 doctors seeded (including `Dr. Kavita Desai` with `isAvailable: false`)

### 3. Frontend Setup

```bash
cd frontend
npm install
npm run dev      # runs on http://localhost:5173
```

---

## REST API Endpoints (`/api/v1`)

| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Public | Register a patient (`bcrypt` hash, role forced to `patient`) |
| `POST` | `/api/v1/auth/login` | Public | Authenticate user and issue 1h JWT (`{ id, role }`) |
| `GET` | `/api/v1/doctors` | Public | List all doctors (cached 60s via `node-cache`, `X-Cache` header) |
| `PATCH` | `/api/v1/doctors/:id` | Doctor | Toggle `isAvailable` and invalidate `doctors:all` cache |
| `POST` | `/api/v1/appointments` | Patient | Book appointment (409 on slot clash, server-computed fee, async reminder) |
| `GET` | `/api/v1/appointments/my` | Patient | List logged-in patient's appointments (sorted newest first, populated doctor) |
| `PATCH` | `/api/v1/appointments/:id/cancel` | Owner only | Cancel a `booked` appointment (403 if not owner, 400 if not `booked`) |
| `PATCH` | `/api/v1/appointments/:id/status` | Doctor | Advance status forward (`booked → checked-in → in-consultation → completed`) |

### Authentication & Authorization Architecture

- **`authGuard` (`backend/middleware/authGuard.js`):** Extracts the `Authorization: Bearer <token>` header, verifies the 1-hour JWT signed with `JWT_SECRET`, and attaches `{ id, role }` to `req.user`. Missing, malformed, invalid, or expired tokens immediately return **HTTP `401 Unauthorized`**.
- **`authorize(...roles)` (`backend/middleware/authorize.js`):** Role-based access control (RBAC) middleware factory placed after `authGuard`. Returns **HTTP `403 Forbidden`** if `req.user.role` is not permitted for the route (e.g., `patient` only for booking/my-appointments, `doctor` only for doctor availability and status progression). `PATCH /api/v1/appointments/:id/cancel` additionally checks resource ownership (`appointment.patientId === req.user.id`), returning `403` for non-owners.
- **`ProtectedRoute` (`frontend/src/components/ProtectedRoute.jsx`):** Client-side route guard reading `{ token, role }` from `AuthContext` (`localStorage`-backed). Unauthenticated users (`!token`) are redirected to `/`, and users lacking `requiredRole` (such as non-doctors visiting `/doctor`) are redirected to `/my-appointments`.

### Richardson Maturity Model (Task 3)

MediSlot reaches **Richardson Maturity Model Level 2 (HTTP Verbs & Status Codes)**.  
It exposes resource-oriented URIs under `/api/v1/doctors` and `/api/v1/appointments` using standard HTTP verbs (`GET`, `POST`, `PATCH`) and semantically accurate status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`), without implementing Level 3 HATEOAS hypermedia links in JSON payloads.

---

## Frontend Lazy Loading & Bundle-Size Comparison (Task 2)

`DoctorPanel` is loaded on demand via `React.lazy(() => import('./pages/DoctorPanel'))` wrapped in `<Suspense fallback={...}>`.

| Build Configuration | Main JS Bundle Size | Gzipped Size | `DoctorPanel` Chunk |
| :--- | :--- | :--- | :--- |
| Before `React.lazy` (eager import) | `181.18 kB` (`dist/assets/index-DOEpQP2Q.js`) | `58.43 kB` | Bundled inside main chunk |
| After `React.lazy` (lazy-loaded route) | `180.42 kB` (`dist/assets/index-BvGhkq8p.js`) | `58.54 kB` | `2.09 kB` (`1.00 kB` gzip, `DoctorPanel-CxDywkLo.js`) |

---

## Caching & Event-Driven Reminder Evidence (Task 5)

### `GET /api/v1/doctors` Response-Time & Cache Invalidation Measurement

| Step | Request | `X-Cache` Header | Measured Time |
| :--- | :--- | :--- | :--- |
| 1 | `GET /api/v1/doctors` (initial DB query) | `MISS` | `43.40 ms` |
| 2 | `GET /api/v1/doctors` (cached in `node-cache`, 60s TTL) | `HIT` | `4.30 ms` |
| 3 | `PATCH /api/v1/doctors/:id` (doctor toggle + `cache.del`) | `—` | `106.16 ms` |
| 4 | `GET /api/v1/doctors` (post-invalidation DB query) | `MISS` | `53.13 ms` |

Serving `GET /api/v1/doctors` from `node-cache` in memory eliminates the MongoDB Atlas query and network round-trip, reducing response latency by **~90%** on the verified run (`43.40 ms` down to `4.30 ms`). Updating availability via `PATCH /api/v1/doctors/:id` deletes `doctors:all` immediately so the subsequent `GET` returns `X-Cache: MISS` with fresh database state.

### Non-Blocking `EventEmitter` Reminder Console Log

Captured backend server log showing `POST /api/v1/appointments` returning HTTP `201` in `224 ms` before the 2-second simulated SMS reminder finishes (`2,015 ms` elapsed between start and done):

```text
[REMINDER] start | 2026-12-08T09:37:18.518Z | Appointment MS1796722638402811 with Dr. Priya Sharma on 2027-01-15 at 10:00
[POST] [/api/v1/appointments] [201] [224 ms]
[REMINDER] done | 2026-12-08T09:37:20.533Z | SMS reminder sent for MS1796722638402811
```

### Verification Evidence (`evidence/`)

- `evidence/01-production-build-output.png` — Frontend Vite production build terminal output
- `evidence/02-dist-assets-folder.png` — Emitted `frontend/dist/assets/` showing `index-BvGhkq8p.js` and `DoctorPanel-CxDywkLo.js`
- `evidence/03-react-lazy-and-dynamic-import.png` — `React.lazy()` source, compiled dynamic import, and `dist/index.html`
- `evidence/04-get-doctors-cache-miss-hit.png` — **Live HTTP verification** (not Postman GUI): `GET /api/v1/doctors` `X-Cache: MISS` vs `HIT`
- `evidence/05-patch-doctor-cache-invalidation.png` — **Live HTTP verification** (not Postman GUI): `PATCH /api/v1/doctors/:id` & cache invalidation
- `evidence/06-post-appointment-201.png` — **Live HTTP verification** (not Postman GUI): `POST /api/v1/appointments` HTTP `201 Created`
- `evidence/07-async-reminder-event.png` — Backend `node server.js` console output showing `201` and async `[REMINDER] start` / `done` logs

---

## Scaling Analysis — 3 Load-Balanced Backend Instances (Task 5d)

Running three Express instances behind a load balancer breaks in-process state in three ways: `node-cache` becomes inconsistent because invalidating `doctors:all` on one instance leaves stale data on the other two; the in-process `EventEmitter` runs reminders inside a single Node process, risking dropped jobs on restarts or uneven CPU load; and a read-then-write `findOne` slot-clash check across separate instances has a race condition where two concurrent bookings both see the slot as free and double-book it. To restore **stateless service design**, replace `node-cache` with a shared **Redis** cache, replace `EventEmitter` with a durable message queue (**BullMQ/Redis** or **RabbitMQ**), and enforce atomicity at the database layer using a **MongoDB partial unique index** on `{ doctorId: 1, date: 1, timeSlot: 1 }` (`partialFilterExpression: { status: { $ne: 'cancelled' } }`) so concurrent inserts fail cleanly with a duplicate-key conflict (`409`).
