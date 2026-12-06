# NOEEUM

### Speak Smarter, Speak Confidently.

![React](https://img.shields.io/badge/React-Frontend-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-Language-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-Build_Tool-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-Styling-06B6D4?logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Backend-3ECF8E?logo=supabase&logoColor=white)
![Status](https://img.shields.io/badge/Status-In_Development-F18B27)

## About

NOEEUM is an AI-powered public speaking coach web application designed to help users prepare for important moments through personalized practice, speaking simulations, actionable feedback, and progress tracking.

Our mission is to help people communicate more effectively and confidently through accessible, personalized speaking practice.

## Core Features

- **Authentication** — Sign in with Google OAuth or email and password, including password reset and protected routes.
- **Personalized Onboarding Quiz** — 4-step setup capturing speaking goals, experience level, challenges, and optional initial event schedule.
- **Smart Planner** — Create, edit, and delete upcoming speaking events with customizable practice sessions that auto-complete after practicing.
- **Speaking Simulation** — Practice with live browser microphone recording or upload existing audio recordings (MP3, M4A, WAV, OGG, WEBM up to 15 MB).
- **AI Speech Analysis & Synced Transcript** — Server-side Gemini audio analysis generating verbatim Indonesian transcripts (preserving filler words like `"ee"` / `"umm"`), clickable synced subtitles, WPM, speaking scores, strengths, and suggestions.
- **Progress Tracking & Practice History** — Real weekly score chart, skill averages, daily streak, achievements, audio replay, and full recording controls (edit title/transcript, download audio, delete audio-only, or delete session).
- **Bootcamp Courses** — Structured speaking modules with progress synced to Supabase.
- **Privacy & Data Controls (UU PDP)** — Recording consent notice, Privacy Policy & Terms pages, JSON data export, bulk recording wipe, and permanent account deletion.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React |
| Language | TypeScript |
| Build Tool | Vite |
| Styling | Tailwind CSS |
| Backend & Database | Supabase (PostgreSQL + Row Level Security) |
| Storage & Serverless | Supabase Storage + Supabase Edge Functions (Deno) |
| Authentication | Supabase Auth (Google OAuth + Email/Password) |
| AI Speech Analysis | Google Gemini API (via Supabase Edge Function) |
| Hosting | Netlify |
| Version Control | GitHub |

## Getting Started

### Prerequisites

- Node.js
- npm
- Git
- A Supabase project (with Google OAuth & Storage configured)
- A Google Gemini API key (stored as a Supabase Edge Function secret)

### Installation

Clone the repository:

    git clone https://github.com/aprilivaldy/noeeum-web.git

Navigate to the project directory:

    cd noeeum-web

Install dependencies:

    npm ci

### Environment Setup

1. Copy `.env.example` to `.env.local`:

       cp .env.example .env.local

2. Fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` from **Supabase Dashboard → Project Settings → Data API / API Keys**. Never commit `.env.local` or secret keys.
3. In **Supabase SQL Editor**, run the migrations in order:
   - `supabase/migrations/0001_initial_schema.sql`
   - `supabase/migrations/0002_privacy_and_recording_controls.sql`
4. In **Supabase Edge Functions**:
   - Add the `GEMINI_API_KEY` secret under **Edge Functions → Secrets**.
   - Deploy `supabase/functions/analyze-speech/index.ts` as `analyze-speech`.
   - Deploy `supabase/functions/delete-account/index.ts` as `delete-account`.

Start the development server:

    npm run dev

Open the local URL displayed in your terminal (`http://localhost:5173`).

### Production Build

    npm run build

## Project Structure

    noeeum-web/
    ├── public/
    │   └── _redirects
    ├── src/
    │   ├── components/
    │   ├── contexts/
    │   ├── data/
    │   ├── lib/
    │   ├── pages/
    │   ├── styles/
    │   ├── App.tsx
    │   ├── index.css
    │   ├── main.tsx
    │   └── vite-env.d.ts
    ├── supabase/
    │   ├── functions/
    │   │   ├── analyze-speech/
    │   │   └── delete-account/
    │   └── migrations/
    ├── .env.example
    ├── netlify.toml
    ├── package.json
    ├── package-lock.json
    ├── tailwind.config.ts
    ├── tsconfig.json
    ├── vite.config.ts
    └── README.md

## Development Status

- [x] Initial frontend implementation
- [x] Initial color system
- [x] GitHub repository setup
- [x] Production build verification
- [x] Frontend refinement
- [x] Smart Planner implementation
- [x] Backend integration
- [x] Google Authentication
- [x] Audio recording and processing
- [x] AI analysis and personalized feedback
- [ ] User acceptance testing
- [ ] MVP deployment

## Development Team

| Developer | Responsibility |
|---|---|
| Aldy — @aprilivaldy | UI/UX & Frontend Development |
| Alden — @Aldemor7 | Backend & AI Integration |

## Development Workflow

Pull the latest changes before starting development:

    git pull origin main

After completing and testing your changes:

    git add .
    git commit -m "Describe your changes"
    git push origin main

Use separate branches when working on features simultaneously to minimize merge conflicts.

Never commit API keys, credentials, environment secrets, or private user data.

## License

Copyright © 2026 NOEEUM. All rights reserved.

This repository is intended for internal development by the NOEEUM team.

---

**NOEEUM — Prepare. Practice. Perform.**
