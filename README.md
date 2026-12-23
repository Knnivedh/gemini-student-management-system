# Student Management System

A full-stack CRUD application for managing student records: add, view, edit and
delete students, with search by name/email and filters by course, year and status.

**Stack:** React 18 (Vite) frontend · Node.js + Express REST API · SQLite database
(via Node's built-in `node:sqlite` — no native modules to compile, no external
services, no accounts or API keys needed).

## Prerequisites

- Node.js **22.5 or newer** (for the built-in `node:sqlite` module) and npm.
  Check with `node --version`.

## Setup and run

```bash
npm install
```

### Option A — production-style, single server (recommended for review)

```bash
npm run build   # builds the React app into dist/
npm start       # Express serves the API + built UI
```

Open **http://localhost:3001**

### Option B — development mode (hot reload)

```bash
npm run dev     # API on :3001 and Vite dev server on :5173 together
```

Open **http://localhost:5173** (Vite proxies `/api` calls to the Express server).

On first start the app creates `data/students.db` and seeds it with **12 dummy
students** so the UI is usable immediately. To reset to the seed data, stop the
server, delete `data/students.db`, and start again (or run `npm run seed`).

Environment variables (optional): `PORT` (default `3001`), `DB_PATH`
(default `data/students.db`).

## Tests

```bash
npm test
```

Runs the API test suite (`tests/api.test.js`, Node's built-in test runner)
against an in-memory seeded database: health check, listing, search, combined
filters, the full create → read → update → delete cycle, duplicate-email
rejection (409), validation errors (422), 404 handling, and input normalisation.

## Features

- **Student CRUD** — create, list, view, edit, delete (with confirmation).
- **Search** by name or email (case-insensitive, debounced in the UI).
- **Filters** by course, year (1–4) and status (active / inactive / graduated),
  combinable with search; sorting by name, newest, oldest or GPA.
- **Validation** on both client and server: required names, email format,
  unique email, phone format, course/year/status allow-lists, GPA 0.0–4.0,
  enrollment date format. Server errors are shown next to the form fields.
- **Summary stats** — matching count, active/graduated counts, average GPA.
- **Responsive UI** — table on desktop, stacked cards on small screens;
  add/edit in a modal form; toast feedback on save/delete.
- **Seed data** — 12 fictional students across 6 courses, inserted only when
  the database is empty (existing data is never overwritten).

## API

All responses are JSON. Errors use `{ "error": "...", "details": { field: msg } }`.

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/api/health` | `{ status, students }` |
| GET | `/api/meta` | Allowed courses, statuses, years |
| GET | `/api/students?q=&course=&year=&status=&sort=&page=&pageSize=` | List + search + filter + sort + paginate → `{ data, total, page, pageSize }` |
| GET | `/api/students/:id` | One student |
| POST | `/api/students` | Create (201; 409 duplicate email; 422 validation) |
| PUT | `/api/students/:id` | Replace/update a student |
| DELETE | `/api/students/:id` | Delete (204) |

Student fields: `id, firstName, lastName, email, phone, course, year, status,
enrollmentDate, gpa, address, createdAt, updatedAt`.

Example:

```bash
curl -X POST http://localhost:3001/api/students \
  -H 'Content-Type: application/json' \
  -d '{"firstName":"Test","lastName":"Student","email":"test@example.edu",
       "course":"Computer Science","year":2,"status":"active","gpa":3.5}'
```

## Project structure

```
├── index.html              Vite entry page
├── vite.config.js          Vite + /api proxy for dev mode
├── scripts/dev.js          Runs API + Vite together (npm run dev)
├── server/
│   ├── index.js            Server entry point (PORT, DB_PATH)
│   ├── app.js              Express app + REST routes
│   ├── db.js               SQLite schema, seeding, row mapping
│   ├── validation.js       Server-side validation/normalisation
│   ├── constants.js        Courses / statuses / years allow-lists
│   ├── seedData.js         12 dummy students
│   └── seed-cli.js         `npm run seed`
├── src/
│   ├── main.jsx            React entry point
│   ├── App.jsx             List, search/filter toolbar, stats, modal wiring
│   ├── api.js              Fetch wrapper for the REST API
│   ├── styles.css          Responsive styling (no CSS framework)
│   └── components/StudentForm.jsx   Add/edit form with validation
├── tests/api.test.js       API tests (node:test)
└── data/students.db        Created at runtime (not in the zip)
```

## Architecture notes

- The Express app is built by a factory (`createApp(db)` in `server/app.js`)
  around an injected database handle, so tests run the real routes against an
  in-memory SQLite database with no mocking.
- All SQL uses bound parameters (no string interpolation of user input);
  the sort order is chosen from a fixed allow-list.
- Email uniqueness is enforced by a `UNIQUE ... COLLATE NOCASE` column and
  surfaced as HTTP 409.
- In production mode Express serves the built frontend from `dist/`, so the
  whole app runs as one process on one port.

## Honest limitations

- **Dummy data only.** The 12 seed students are fictional examples; there is
  no real institutional data and no import/export (CSV etc.).
- **Local database.** SQLite file on disk — fine for a single local user/demo,
  not a hosted multi-user database. No backups or migrations beyond
  create-if-not-exists.
- **No authentication/authorisation.** Anyone who can reach the server can
  view and modify records. Do not expose it publicly as-is.
- **No pagination controls in the UI** (the API supports `page`/`pageSize`;
  the UI requests up to 100 rows, which suits the seed/demo scale).
- Requires Node ≥ 22.5 for `node:sqlite`; on older Node versions the server
  will not start.
- Phone/address are free-text with basic format checks only.

A screenshot of the running UI is included as `screenshot.png`.

## Live demo

https://gemini-student-management.nivedhbhat15.workers.dev

Deployed on Cloudflare Workers + D1 (see `deploy/README.md`); the local
Express + SQLite version above is the canonical run.
