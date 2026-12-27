# Stream Maintainer — 2027: My Year of Transformation

Stream Maintainer is a local-first personal life management web application designed for **January 1, 2027 – December 31, 2027**. It combines annual vision, goal prioritization, bucket list tracking, monthly missions, a dedicated 2027 calendar with Saturday rotation and Fun Friday rules, a daily planner, habit consistency tracking, progressive learning targets, and JSON backup/restore.

## Technology Stack

- **Frontend:** React 19, TypeScript, Vite
- **Styling:** Tailwind CSS v4 (Light, Dark, and System theme support)
- **Routing:** React Router v7
- **Icons:** Lucide React
- **Local Persistence:** IndexedDB via Dexie.js (`dexie`, `dexie-react-hooks`)
- **Date Utilities:** `date-fns` + date-only (`YYYY-MM-DD`) helpers to prevent UTC shift bugs
- **Charts:** Recharts
- **PWA:** Web App Manifest (`public/manifest.webmanifest`) & offline shell Service Worker (`public/sw.js`)
- **Testing:** Vitest

## Installation & Commands

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Run unit tests
npm test

# Run linter
npm run lint

# Build for production
npm run build
```

## Folder Structure

```text
src/
├── components/
│   ├── layout/          # Responsive sidebar & mobile bottom navigation
│   └── ui/              # Modal and ConfirmDialog
├── context/             # AppProvider (settings, theme, Asia/Kolkata today)
│   └── seed.ts / db.ts  # Dexie.js schema (v2, 26 tables) and one-time seed data
├── pages/               # 19 pages across Overview, Planning, Development, Personal, and System
├── services/            # Scheduling, Saturday rotation, habit consistency, JSON backup/restore
├── tests/               # Vitest unit tests
├── types/               # TypeScript interfaces for all entities
└── utils/               # Date-only, time formatting, and INR formatting helpers
```

## Database & Persistence

- Uses **IndexedDB** (`StreamMaintainer2027`, Schema Version `2`) via Dexie.js.
- Default data is seeded **once** on first launch (`seedDatabaseIfNeeded()` and `seedPhase2To4IfNeeded()`), never overwriting user modifications.
- **Note on Local Storage:** Data lives locally in your browser's IndexedDB. Clearing browser site data will remove local records, and there is no automatic cloud synchronization. Use **Settings → Export JSON Backup** regularly.

## Scheduling Rules & Customization

All scheduling rules can be adjusted in **Settings & Backup** (`/settings`):

- **Office Hours:** Default `09:30` – `19:00` (with morning prep `07:30`–`09:00` and evening relaxation until `20:30`).
- **Sleep Target:** Default `7` hours (`22:30` – `05:30`), with overnight conflict detection.
- **Saturday Rotation:** Calculated by occurrence within the calendar month (`1st` & `3rd` Saturdays = Working; `2nd`, `4th`, `5th` = Leave). Across 2027 by default: **52 Saturdays = 24 Working + 28 Leave**.
- **Fun Friday:** Fridays follow the office schedule until `19:00`, with dedicated leisure starting `20:00` onward.
- **Manual Overrides:** Click the edit icon on any date in the **2027 Calendar** (`/calendar`) to set a holiday, personal leave, or custom working day (overrides take precedence over recurring rules).
- **Daily Productivity Modes:** Switch between **Minimum Day**, **Normal Day**, and **High-Energy** in the Daily Planner without guilt or task deletion.

## Backup & Restore

1. Open **Settings & Backup** (`/settings`).
2. Click **Export JSON Backup** to download a versioned `.json` snapshot of all database tables.
3. Click **Import JSON Backup** to validate and preview a backup file, then choose **Merge** (upsert records) or **Replace** (clear and restore).

## Implemented Features (Phases 1–5)

- **Overview:** Dashboard (with live Career/Exam and Finance/Freelance summary cards), 2027 Calendar (Year/Month/Week, Saturday rotation, overrides), Daily Planner (Top 3 tasks, Time Blocks, Conflict Detection, Productivity Modes).
- **Planning:** Annual Vision & Personal Rules, 12 Monthly Missions, Sunday Weekly Review (live weekly stats + 10 reflection questions), Goals, Bucket List (Buying INR, Common, Health, Experiences, Activities to Reduce), Habit Tracker (Monthly Grid, Streaks, Rest Days).
- **Development:** Government Exams (`/exams`, tentative vs verified dates), Syllabus Tracker (`/syllabus`, 1/3/7/14/30-day spaced revision), Mock Tests (`/mock-tests`, score/accuracy trends), Tech & Career (`/career`, learning paths + Govt vs IT decision comparison), Freelancing (`/freelancing`, Lo-Velora client pipeline & outreach).
- **Personal:** Finance (`/finance`, INR ledger, savings separation, Recharts monthly trend), Health (`/health`, supportive wellness logs & appointments), Journal (`/journal`, daily/weekly/purpose prompts & goal linking).
- **System & PWA:** Expanded Analytics (`/analytics`, real-data Recharts dashboards with date-range filters), Settings & JSON Backup/Restore (`/settings`), and offline-ready PWA shell (`/manifest.webmanifest`, `/sw.js`).

## Deployment

This is a static Vite SPA with client-side routing (`BrowserRouter`) and local-first IndexedDB persistence.

### Vercel
- `vercel.json` is pre-configured with an SPA rewrite to `/index.html`.
- Connect your GitHub repository in Vercel (Framework Preset: **Vite**, Build Command: `npm run build`, Output Directory: `dist`) or run `npx vercel --prod`.

### Netlify
- `netlify.toml` is pre-configured with `npm run build`, publish directory `dist`, and `/* -> /index.html` (status `200`).
- Connect your GitHub repository in Netlify or run `npx netlify deploy --prod`.

### GitHub Pages
- `.github/workflows/deploy.yml` builds and deploys `dist/` to GitHub Pages on every push to `main`.
- In your GitHub repository: **Settings → Pages → Source → GitHub Actions**.
