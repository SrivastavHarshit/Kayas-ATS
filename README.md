# ⚡ Kayas ATS — Full Stack Applicant Tracking System

A complete Applicant Tracking System built with **Node.js + Express + SQLite** backend and a **vanilla JS** frontend.

---

## 📁 Project Structure

```
kayas-ats/
├── backend/
│   ├── server.js          # Express server (entry point)
│   ├── database.js        # SQLite setup + seed data
│   ├── package.json
│   └── routes/
│       ├── jobs.js        # Job Requisitions CRUD
│       ├── candidates.js  # Candidates CRUD + stage updates
│       ├── interviews.js  # Interview scheduling
│       └── dashboard.js   # Stats + pipeline view
└── frontend/
    ├── index.html         # Main app HTML
    ├── css/
    │   └── styles.css     # All styles
    └── js/
        ├── api.js         # API helper layer
        └── app.js         # All frontend logic
```

---

## 🚀 Quick Start

### Prerequisites
- **Node.js** v18+ → https://nodejs.org

### Step 1 — Install dependencies
```bash
cd kayas-ats/backend
npm install
```

### Step 2 — Start the server
```bash
npm start
```

### Step 3 — Open in browser
```
http://localhost:3001
```

That's it! The app will auto-seed the database with sample data on first run.

---

## 🌐 API Endpoints

### Jobs
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/jobs | List all jobs |
| GET | /api/jobs/:id | Get job details |
| POST | /api/jobs | Create new job |
| PUT | /api/jobs/:id | Update job |
| DELETE | /api/jobs/:id | Delete job |

### Candidates
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/candidates | List all candidates |
| GET | /api/candidates/:id | Get candidate details |
| POST | /api/candidates | Add new candidate |
| PUT | /api/candidates/:id | Update candidate |
| PATCH | /api/candidates/:id/stage | Move to new stage |
| DELETE | /api/candidates/:id | Delete candidate |

### Interviews
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/interviews | List all interviews |
| POST | /api/interviews | Schedule interview |
| PUT | /api/interviews/:id | Update interview |
| DELETE | /api/interviews/:id | Delete interview |

### Dashboard
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/dashboard/stats | All dashboard metrics |
| GET | /api/dashboard/pipeline | Kanban pipeline data |

---

## ✨ Features

- **Dashboard** — Live stats, hiring funnel, recent activity
- **Job Requisitions** — Create, filter, and manage open positions
- **Candidates** — Full profiles with skills, CTC, experience, source tracking
- **Pipeline** — Kanban board with drag-ready stage cards
- **Interviews** — Schedule & track all interviews with meeting links
- **Reports** — Recruitment analytics and funnel breakdown
- **Search** — Global search across candidates and jobs
- **Real-time data** — All data fetched live from SQLite database

---

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Node.js, Express.js |
| Database | SQLite (via better-sqlite3) |
| Frontend | Vanilla JS, HTML5, CSS3 |
| Fonts | Google Fonts (Sora + DM Sans) |

---

## 📝 Development

For development with auto-reload:
```bash
npm run dev
```
(requires nodemon, included in devDependencies)

---

Built with ❤️ — Kayas ATS v1.0
