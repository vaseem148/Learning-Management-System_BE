# LumenLMS

> This repository is the **backend**. The frontend is in [Learning-Management-System_FE](https://github.com/vaseem148/Learning-Management-System_FE).
> Clone both next to each other and the commands below work as they are:
>
> ```bash
> git clone https://github.com/vaseem148/Learning-Management-System_BE lms_backend
> git clone https://github.com/vaseem148/Learning-Management-System_FE lms_frontend
> ```

A full-stack Learning Management System — course authoring, enrollment and progress
tracking, auto-graded quizzes, human-graded assignments, per-lesson discussions,
verifiable certificates, and analytics dashboards for all three roles.

**Stack:** React 19 + Vite + Tailwind · Node + Express + MongoDB (Mongoose) · JWT auth

---

## Quick start

Two terminals.

```bash
# terminal 1 — API on http://localhost:5000
cd lms_backend
npm install
npm run dev

# terminal 2 — app on http://localhost:5173
cd lms_frontend
npm install
npm run dev
```

Open **http://localhost:5173** and sign in with a demo account (the login page has
one-click buttons that fill these in):

| Role | Email | Password |
|---|---|---|
| Student | `ravi@lms.dev` | `student123` |
| Instructor | `arjun@lms.dev` | `instructor123` |
| Admin | `admin@lms.dev` | `admin123` |

### About the database

MongoDB is **not required to get started**. If `MONGO_URI` is empty in
`lms_backend/.env`, the server boots an in-memory MongoDB and seeds it
automatically — 15 users, 10 courses, 98 lessons, quizzes, assignments,
enrollments, reviews and discussions.

That data resets on every restart. To persist it, point `MONGO_URI` at a real
database and seed once:

```bash
# lms_backend/.env
MONGO_URI=mongodb://localhost:27017/lms
# or an Atlas connection string

cd lms_backend && npm run seed
```

---

## What it does

### Students
- Browse a filterable catalog (category, level, price, rating, sort)
- Preview the first lesson of any course before enrolling; the rest stays locked
- Work through lessons with a persistent sidebar, progress bar and prev/next
- Take auto-graded quizzes with a countdown, attempt limits and a per-question
  review that reveals the answer key only after submission
- Submit assignments (text or file upload) and read the instructor's written feedback
- Ask questions on a specific lesson; threads can be upvoted and resolved
- Hit 100% and a certificate is issued automatically, with a public verification page
- Dashboard: progress ring, per-course progress, quiz-score trend, category mix, streak

### Instructors
- Create courses; organise them into sections and lessons (video, article, quiz, assignment)
- Build quizzes with multiple choice, per-question points, explanations, pass mark,
  time limit and attempt cap
- Post assignments and grade submissions with points + feedback
- Publish/unpublish (publishing is blocked until at least one lesson exists)
- Studio dashboard: revenue, students, ratings, completion rate, pending grading
- Per-course analytics: enrollment trend, progress distribution, **per-lesson
  completion with automatic drop-off detection**

### Admins
- Platform dashboard: users by role, revenue, enrollments, certificates, signups,
  category demand, top courses
- User management: search, filter, change role, deactivate, delete

### Throughout
- ⌘K / Ctrl+K command palette searching courses, your lessons and instructors
- Notification bell with unread badge, polling, mark-read and clear
- Toasts, skeletons, empty states and error states on every async surface

---

## Design

The UI is a dark **"Aurora Glass"** system: drifting colour blobs behind a faint
grid, frosted-glass surfaces, and a violet→teal gradient for primary actions.

Chart colours are a separate, deliberately different palette. Because UI accents
are too light to read as data marks on a dark surface, the series colours were
picked against the chart surface (`#0B0B18`) and validated — every pair clears
the colourblind-separation, normal-vision, lightness-band and contrast checks:

```
#8A63FF   #00AB93   #BE8030   #B82A66
violet    teal      amber     pink
```

Charts also ship a data-table toggle, so identity is never carried by colour alone.

---

## Project layout

```
lms_backend/
  src/
    config/db.js           Mongo connection + in-memory fallback
    models/                11 Mongoose models
    middleware/            auth, role guards, zod validation, uploads, errors
    controllers/           business logic
    routes/                REST endpoints
    utils/                 ApiError, asyncHandler, JWT, notifications
    seed/                  demo data generator
    app.js  server.js

lms_frontend/
  src/
    api/                   axios client + typed endpoint map
    store/                 zustand (auth, toasts, palette)
    hooks/                 useFetch, useDebounced
    lib/utils.js           formatters + shared constants
    components/
      ui/                  Button, Card, Modal, Toast, Progress, Tabs…
      layout/              Aurora, Navbar, CommandPalette, AppShell
      course/              CourseCard, Quiz/Assignment/Discussion panels
      charts/              validated Recharts wrappers
    pages/                 landing, auth, catalog, course, learn,
                           student/, instructor/, admin/
```

---

## API

Base URL `/api`. All authenticated routes take `Authorization: Bearer <token>`.

| Group | Endpoints |
|---|---|
| Auth | `POST /auth/register` · `POST /auth/login` · `GET|PATCH /auth/me` · `PATCH /auth/password` |
| Courses | `GET /courses` · `GET /courses/:idOrSlug` · `POST /courses` · `PATCH|DELETE /courses/:id` · `PATCH /courses/:id/publish` |
| Sections | `POST /courses/:id/sections` · `PATCH|DELETE /courses/:id/sections/:sectionId` |
| Lessons | `POST /courses/:courseId/lessons` · `GET|PATCH|DELETE /lessons/:id` · `PATCH /courses/:courseId/lessons/reorder` |
| Enrollment | `POST|DELETE /courses/:courseId/enroll` · `GET /enrollments/me` · `PATCH /courses/:courseId/lessons/:lessonId/complete` |
| Quizzes | `GET|POST /courses/:courseId/quizzes` · `GET|PATCH|DELETE /quizzes/:id` · `POST /quizzes/:id/submit` · `GET /quizzes/:id/results` |
| Assignments | `GET|POST /courses/:courseId/assignments` · `POST /assignments/:id/submit` · `PATCH /assignments/:id/submissions/:submissionId/grade` |
| Certificates | `GET /certificates/me` · `GET /certificates/verify/:certificateId` *(public)* · `POST /certificates/claim/:courseId` |
| Discussions | `GET|POST /courses/:courseId/discussions` · `GET /discussions/:id` · `POST /discussions/:id/replies` · `PATCH /discussions/:id/upvote\|resolve\|pin` |
| Notifications | `GET /notifications` · `PATCH /notifications/:id/read` · `PATCH /notifications/read-all` |
| Analytics | `GET /analytics/student\|instructor\|admin` · `GET /courses/:courseId/analytics` |
| Search | `GET /search?q=` · `GET /search/facets` |
| Users | `GET /users` *(admin)* · `GET /users/:id` · `PATCH /users/:id/role\|active` |

Responses are uniform:

```jsonc
{ "success": true,  "data": { /* … */ }, "message": "…" }
{ "success": false, "message": "…", "details": ["field: problem"] }
```

---

## Security

- Passwords hashed with bcrypt (cost 10) and never selected by default
- JWT with role claims; every protected route re-reads the live user, so a
  deactivated or deleted account is rejected immediately
- Ownership checks on every write — one instructor cannot touch another's course
- Lesson bodies, video URLs and resources are stripped server-side for anyone not
  enrolled; the client never receives locked content
- Quiz answer keys are removed from the payload until an attempt is submitted
- Self-service registration cannot create an admin
- Helmet, CORS allowlist, rate limiting (tighter on `/api/auth`), zod validation,
  upload type and size limits

---

## Environment

`lms_backend/.env`

```ini
PORT=5000
NODE_ENV=development
MONGO_URI=                 # blank → in-memory MongoDB (dev only)
JWT_SECRET=change_me       # required
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173,http://localhost:5174
```

`lms_frontend/.env`

```ini
VITE_API_URL=/api          # dev: goes through the Vite proxy
VITE_SERVER_URL=           # dev: blank; production: your API origin
```

For production set `VITE_API_URL` to the deployed API (e.g.
`https://api.example.com/api`) and `VITE_SERVER_URL` to its origin so uploaded
files resolve.

---

## Scripts

| Location | Command | Does |
|---|---|---|
| `lms_backend` | `npm run dev` | API with nodemon |
| `lms_backend` | `npm start` | API once |
| `lms_backend` | `npm run seed` | Wipe and reseed demo data |
| `lms_frontend` | `npm run dev` | Vite dev server |
| `lms_frontend` | `npm run build` | Production build to `dist/` |
| `lms_frontend` | `npm run preview` | Serve the built bundle |
