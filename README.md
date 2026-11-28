# Sentinel Command Frontend

[![CI](https://github.com/kishorep26/sentinel-command-frontend/actions/workflows/ci.yml/badge.svg)](https://github.com/kishorep26/sentinel-command-frontend/actions/workflows/ci.yml)

## Overview
A modern frontend application for the Sentinel Command system, providing an intuitive interface for monitoring, managing, and controlling security operations. The application features real-time data visualization, command execution, and comprehensive dashboard analytics for security management.

## Key Features
- Real-time security monitoring dashboard
- Command execution interface with role-based access
- Interactive data visualization and analytics charts
- Alert notification system with priority management
- User authentication and authorization
- Responsive design for desktop and mobile devices
- Integration with backend API services
- Dark mode support for extended use

## Technology Stack
- Framework: Next.js 16 (App Router, Turbopack, React Compiler) with React 19 and TypeScript
- Auth: Clerk (`@clerk/nextjs` 7), route protection in `proxy.ts`
- State: Zustand 5, live updates over a WebSocket to the FastAPI backend
- Maps: Leaflet 1.9 with React Leaflet 5
- UI: Tailwind CSS 4, lucide-react icons, Sonner toasts, Outfit via `next/font`
- Tooling: TypeScript 7 (`tsc`) with the TypeScript 6 compatibility package for typescript-eslint, ESLint 10, Vitest 5 + Testing Library
- Runtime: Node.js 26 (`.nvmrc`, `engines`)

## Screenshots

![Sentinel Command Interface](https://htbuikuqbwstckwscktq.supabase.co/storage/v1/object/public/images/projects/Sentinel-Command.png)

## Getting Started
1. Use Node.js 26 (`nvm use`) and install dependencies: `npm ci`
2. Copy `.env.local.example` to `.env.local` and set `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_API_KEY`,
   `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY`
3. Start the development server: `npm run dev`
4. Open http://localhost:3000

Checks: `npm run type-check`, `npm run lint`, `npm test`, `npm run build`

## Deployment
Deployed on Vercel (build command `next build`, Node.js 26.x pinned through `engines` in `package.json`).
Set the same environment variables in the Vercel project settings.
