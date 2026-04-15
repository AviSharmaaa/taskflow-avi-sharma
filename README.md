# TaskFlow — Frontend

A minimal task management UI built for the TaskFlow take-home. Users can sign in, create projects, and manage tasks on a three-column status board. The backend is mocked in the browser by a custom axios adapter (see §2), so the whole stack runs from a single Docker container.

> **Role:** Frontend · **Language:** TypeScript · **Framework:** React 19 + Vite

---

## 1. Overview

**What it does**
- Email/password register + login, JWT persisted across refreshes, show/hide password toggle
- Projects: create, edit, delete (owners only), list projects you own or have tasks in, paginated list with URL-synced page state
- Project detail: status/count strip (hits `/projects/:id/stats`), filter tasks by status and assignee
- Tasks: create, edit, delete, and drag-and-drop across status columns with keyboard support
- Optimistic status updates (cards move columns immediately, revert on failure)
- Responsive layout (375 px mobile through 1280 px desktop) with dark-mode toggle
- Route-level code-splitting — login/register ship ~1 KB gzipped each

**Tech stack**
- React 19 + TypeScript + Vite
- Tailwind CSS v4 + shadcn/ui (Radix primitives, Lucide icons)
- React Router v7
- TanStack Query (server state)
- React Hook Form + Zod (forms + validation)
- Axios (HTTP)
- Sonner (toasts), next-themes (theme)
- @dnd-kit (board drag-and-drop), framer-motion (transitions)
- Custom **axios adapter** for the mock API; **jose** for JWT sign/verify

---

## 2. Architecture Decisions

### Mock API: a custom axios adapter
The spec permits any mocking approach; I chose a custom axios adapter over MSW. The adapter ([src/mocks/adapter.ts](src/mocks/adapter.ts)) routes requests by method + URL pattern and dispatches to handlers that take a parsed request and return `{ status, data }`. The handlers ([src/mocks/handlers.ts](src/mocks/handlers.ts)) express the full API contract — JWT issuance/verification, 401 vs 403, ownership rules, structured validation errors — without a transport layer.

Why the adapter instead of MSW:
- **One less moving part in the Docker build.** No service-worker registration, no `public/mockServiceWorker.js` to ship, no race between worker activation and the first render.
- **Lighter bundle** (~80 KB gzipped less than pulling MSW + its Node shims into the client).
- **Contract parity is what matters for the hand-off.** Response shapes match Appendix A verbatim, so swapping to a real Go backend is a two-line change: drop `adapter: mockAdapter` in `src/api/client.ts` and remove `initMockApi()` from `src/main.tsx`. MSW would give the same property with more machinery.

Trade-off I accepted: the mock never hits the network, so reviewers can't inspect requests in DevTools' Network tab. To compensate, the adapter logs every request/response to the console as a collapsed group (method, path, status, latency, request body, response body) — the same information the Network tab would show, in a slightly different surface.

### State management: TanStack Query + a thin AuthContext
No Redux/Zustand. Server state lives in the query cache; the only genuinely client-owned state is the authenticated user, which is a small React context. Form state is owned by React Hook Form, scoped to each form. This keeps prop-drilling out and keeps each screen's state surface local.

### Optimistic UI, scoped
Only **task status changes** use optimistic updates (`useChangeTaskStatus`) — the spec calls out this interaction specifically, and it's where the UX benefit is largest (moving a card across a column). Every other mutation is pessimistic: simpler error handling and fewer edge cases for a 3–5 hour project.

### Pagination
`GET /projects` accepts `?page=&limit=` (defaults `1` / `9` — fits the 3-column grid) and returns `{ projects, page, limit, total, total_pages }`. The current page lives in the URL (`?page=2`), not component state, so refreshes and links survive. TanStack Query's `placeholderData: (prev) => prev` keeps the previous page visible while fetching the next one — the grid dims briefly instead of flashing a skeleton. Pagination controls are hidden when there's only one page, so small datasets don't show a one-page navigator. Task lists are not paginated; tasks-per-project is bounded in practice and the status-column layout is a poor fit for Prev/Next.

### Folder structure
```
src/
  api/          axios client, endpoint functions, error extraction
  auth/         AuthContext, ProtectedRoute, PublicOnlyRoute, AuthLayout
  components/
    common/     EmptyState, ConfirmDialog, PasswordInput, SkipLink
    layout/     AppShell, Navbar, ThemeToggle, FullPageSpinner
    ui/         shadcn/ui primitives (pre-scaffolded)
  features/
    projects/   queries, ProjectCard, ProjectFormDialog, ProjectStats
    tasks/      queries, TaskBoard, TaskCard, TaskFormSheet, TaskFilters
  lib/          cn(), query-client, date helpers, form-error helpers, motion
  mocks/        axios adapter, handlers, in-memory DB, JWT helpers, seed data
  routes/       page-level components (Login, Register, Projects, ProjectDetail, NotFound)
  types/        shared TS types
```
Components are grouped by feature, not by kind. Cross-feature primitives live in `components/common`.

### JWT / password handling in the mock
JWTs are HS256-signed via [`jose`](https://github.com/panva/jose), stored in `localStorage`, and sent via an axios request interceptor. A response interceptor on 401 triggers a global sign-out. Passwords in the mock DB are SHA-256'd (Web Crypto) — not bcrypt, because bcrypt isn't available in the browser and this is a client-side mock; a real backend would use bcrypt as the spec requires.

### Persistence
The mock DB is kept in-memory and mirrored to `localStorage` under the key `taskflow-mock-db`. Close the tab and re-open — projects and tasks you created are still there. Clear the key (or Application → Local Storage → Clear) to reseed.


---

## 3. Running Locally

The only prerequisite is Docker.

```bash
git clone https://github.com/AviSharmaaa/taskflow-avi-sharma
cd taskflow-avi-sharma
cp .env.example .env
docker compose up --build
# open http://localhost:3000
```

Stop with `Ctrl+C`, bring down with `docker compose down`.

### Running without Docker (optional)

```bash
npm install
npm run dev   # http://localhost:5173
```

---

## 4. Running Migrations

Not applicable — there is no database. All persistence happens client-side in `localStorage` under the `taskflow-mock-db` key. To reset the seed data, open DevTools → Application → Local Storage → delete that key and reload.

---

## 5. Test Credentials

The mock DB is seeded on first load with two users. Passwords are identical for convenience.

```
Email:    test@example.com
Password: password123

Email:    alice@example.com
Password: password123
```

`test@example.com` owns the seed project "Website Redesign" plus ten additional projects so the pagination UI is observable on first login. `alice@example.com` is assigned to one of the Website Redesign tasks, so both accounts exercise the owner vs. member distinction.

---

## 6. API Reference

All endpoints are served in-browser by the axios adapter. The `VITE_API_BASE_URL` is used only as the pathname prefix (default `http://localhost:4000`) — no network requests leave the client. Auth'd endpoints require `Authorization: Bearer <jwt>`.

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/auth/register` | — | Create account, returns `{ token, user }` |
| POST | `/auth/login` | — | Exchange credentials for JWT |
| GET  | `/auth/me` | ✓ | Return current user (used to rehydrate session) |
| GET  | `/users` | ✓ | List users — used by assignee picker |
| GET  | `/projects` | ✓ | Projects the current user owns or has tasks in. Paginated via `?page=&limit=` (defaults 1 / 9). Returns `{ projects, page, limit, total, total_pages }` |
| POST | `/projects` | ✓ | Create project (caller becomes owner) |
| GET  | `/projects/:id` | ✓ | Project + its tasks |
| PATCH | `/projects/:id` | ✓ owner | Update name/description |
| DELETE | `/projects/:id` | ✓ owner | Delete project and all its tasks |
| GET  | `/projects/:id/tasks` | ✓ | `?status=&assignee=` filters supported |
| POST | `/projects/:id/tasks` | ✓ | Create task |
| PATCH | `/tasks/:id` | ✓ owner/assignee | Update any task fields |
| DELETE | `/tasks/:id` | ✓ owner | Delete task |
| GET  | `/projects/:id/stats` | ✓ | Counts by status + by assignee |

### Error shape
```json
// 400
{ "error": "validation failed", "fields": { "email": "must be a valid email" } }
// 401
{ "error": "unauthorized" }
// 403
{ "error": "forbidden" }
// 404
{ "error": "not found" }
```

See `src/mocks/handlers.ts` for the exact request/response bodies — it's the single source of truth for the mock API.

---

## 7. What I'd Do With More Time

Within the 3–5 hour budget I prioritized getting the full CRUD flow, optimistic status updates, and responsive polish right. With more time, here's what I'd add and what I knowingly traded off — in rough order of value to a reviewer.

### What I'd add next

1. **Tests.** The single highest-leverage addition. I'd start with an integration test around `useChangeTaskStatus` in [src/features/tasks/queries.ts](src/features/tasks/queries.ts) — it exercises the optimistic move + rollback path that's the trickiest UX contract in the app, and a test there protects the behavior the spec explicitly called out. After that, a Testing Library spec for Login that forces a 400 and asserts the per-field error lands on the right input via `applyApiFieldErrors`.
2. **Global error boundary + offline state.** Today a network failure surfaces through each query's `isError` branch, which works but is repetitive. A single `<ErrorBoundary>` around the route outlet plus a `navigator.onLine` banner would consolidate the UX and catch the cases where a component throws outside a query.
3. **Keyboard-first UX beyond the basics.** Tab order, dnd-kit keyboard drag, and Radix menu/select navigation are already in place. Next up: `cmd+k` command palette for project/task search, `n` to create, arrow-key navigation between cards without picking them up.

### What I knowingly traded off

- **SHA-256 over bcrypt** for the mock password hash. bcrypt doesn't run cheaply in the browser and the JWT flow is already demonstrated; a real backend would use bcrypt per the spec.
- **Task lists aren't paginated.** Only the projects list is. Tasks-per-project is bounded in practice and the three-column status board is a poor fit for Prev/Next — I'd switch to virtualization before pagination if this became a real bottleneck.
- **No real-time updates.** Out of scope for a mock-only frontend — would need a WebSocket/SSE channel from a real backend to be meaningful.
