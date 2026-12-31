# Sentinel Command Frontend

[![CI](https://github.com/kishorep26/sentinel-command-frontend/actions/workflows/ci.yml/badge.svg)](https://github.com/kishorep26/sentinel-command-frontend/actions/workflows/ci.yml)

The dispatch console for Sentinel Command, an emergency-dispatch simulation. Describe an
emergency in plain words, and watch it get classified, mapped and assigned to the best
available fire, medical or police unit in a simulated city.

**Live demo:** <https://sentinel-command.vercel.app> (the dashboard is public; training needs
a sign-in) · backend repo
[sentinel-command-backend](https://github.com/kishorep26/sentinel-command-backend)

> The city and its units are **simulated** by the backend. Nothing here dispatches real
> responders.

## What you can do

- **Dashboard** (`/dashboard`, public). A live map of incidents and units, a fleet panel with
  each unit's status and last decision, a dispatch log, and a header that shows the threat
  level from the number of open incidents.
- **Report an incident.** "Deploy Incident" takes a free-text description and an address
  search. The backend splits a complex report into separate incidents and dispatches a unit
  for each; the result appears on the map and in the log.
- **Risk zones.** A map layer drawn from the backend's clustering of past incident locations.
- **Training** (`/training`, signed in). Run a timed scenario, dispatch each event against the
  clock, and get a scored result page.
- **Instructor view** (`/instructor`, instructor role). Every trainee's sessions and scores.

## How it stays live

The backend runs in two ways, and the console works with both:

- State is loaded over HTTP as soon as the dashboard opens and refreshed every 8 seconds.
- A WebSocket is tried alongside. It takes over from polling only once it has delivered a
  message. A long-running backend pushes after every simulation tick; a serverless one
  refuses the socket, and the console simply keeps polling.
- A socket that opens and then stays silent for 45 seconds is closed, and a refused socket is
  retried three times before the console settles on polling.

The data never depends on the socket. An earlier version loaded state only after the socket
failed; when the serverless host began accepting sockets it never wrote to, the dashboard sat
empty. `tests/unit/store.test.ts` covers that case.

## Stack

- Framework: Next.js 16 (App Router, Turbopack, React Compiler) with React 19 and TypeScript
- Auth: Clerk (`@clerk/nextjs` 7); `proxy.ts` protects `/training` and `/instructor`
- State: Zustand 5 (`app/store/sentinel.ts`)
- Maps: Leaflet 1.9 with React Leaflet 5, on OpenStreetMap's own tiles (no API key), darkened
  with a CSS filter
- UI: Tailwind CSS 4, lucide-react icons, Sonner toasts, Outfit via `next/font`
- Tooling: TypeScript 7 (`tsc`) with the TypeScript 6 compatibility package for
  typescript-eslint, ESLint 10, Vitest 5 + Testing Library
- Runtime: Node.js 26 (`.nvmrc`, `engines`)

## Run it locally

```bash
nvm use                      # Node.js 26
npm ci
cp .env.local.example .env.local
npm run dev                  # http://localhost:3000
```

Set these in `.env.local`: `NEXT_PUBLIC_API_URL` (the backend, `http://localhost:8000` when you
run it yourself), `NEXT_PUBLIC_API_KEY`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and
`CLERK_SECRET_KEY`. The app does not start without the two Clerk keys.

```bash
npm run type-check
npm run lint
npm test                     # 13 unit tests
npm run build
```

## Layout

```
app/page.tsx             landing page
app/dashboard/           the dispatch console
app/training/            scenario list, live session, results
app/instructor/          all trainees' sessions
app/components/          map, incident and fleet panels, dispatch log, report dialog
app/store/sentinel.ts    live state: HTTP polling with a WebSocket upgrade
app/lib/                 API client and WebSocket helper
proxy.ts                 Clerk route protection
tests/unit/              store and API client tests
```

## Deployment

Vercel, build command `next build`, Node.js 26.x pinned through `engines` in `package.json`.
