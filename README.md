# The Grid — Lounge Console Frontend

React 19 + Vite + Tailwind CSS v4 Progressive Web App (PWA) used by **The Grid** floor operators and admins (`app.thegridgaming.fun`) to run live gaming stations, bookings, tasks, hardware tracking, analytics, and team management.

## Tech Stack
- **Framework:** React 19, Vite 8, React Router 7 (lazy-loaded route chunks)
- **Styling & Motion:** Tailwind CSS v4, Framer Motion, Phosphor Icons
- **State & Sync:** 5 React Contexts + Socket.IO Client 4 + custom `grid:refresh-app` sync event
- **HTTP:** Axios (`withCredentials: true` for HttpOnly cookie sessions)
- **Charts & Forms:** Recharts, React Hook Form + Zod
- **PWA & Alerts:** Service Worker (`public/sw.js`), Web Push (VAPID), `react-hot-toast`, Web Audio alerts

## Quick Start (Local Development)

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
By default `VITE_API_URL` points to `http://localhost:5000/api`. Make sure the backend server is running first.

### 3. Run the dev server
```bash
npm run dev
```
Other scripts:
- `npm run build` — production bundle (`dist/`)
- `npm run preview` — preview production build locally
- `npm run lint` — run ESLint

## Folder Structure
```text
client/
├── public/
│   ├── manifest.json       # PWA install manifest (standalone mode)
│   └── sw.js               # Service worker (network-first fetch + background Web Push)
└── src/
    ├── App.jsx             # Provider tree, lazy routes, role-based Admin vs Operator route tables
    ├── context/            # Auth, Socket, Notification, Timer, and Pricing global state
    ├── services/           # Axios client (api.js), Socket client (socket.js), and 13 API modules
    ├── pages/              # Operator pages + pages/admin/* (Admin/Owner-only views)
    ├── components/         # Layouts, UI primitives (Sheet/Modal/Dropdown), and feature components
    ├── utils/              # Audio alerts, Web Push / browser notifications, formatters, toasts
    └── config/ & constants/# Fallback pricing & static game metadata
```

## Documentation
- **[Frontend Architecture](docs/ARCHITECTURE.md)** — provider nesting order, role-based routing, real-time sync, PWA/Web Push flow, and error reporting.

## Deployment
- Deployed on **Vercel** (`vercel.json` handles SPA rewrites to `index.html`).
- Set `VITE_API_URL` in Vercel Project Settings to your production backend API URL (e.g., `https://api.thegridgaming.fun/api`).
