# NOEEUM

### Speak Smarter, Speak Confidently.

![React](https://img.shields.io/badge/React-Frontend-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-Language-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-Build_Tool-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-Styling-06B6D4?logo=tailwindcss&logoColor=white)
![Status](https://img.shields.io/badge/Status-In_Development-F18B27)

## About

NOEEUM is an AI-powered public speaking coach designed to help users prepare for important moments through personalized practice, speaking simulations, actionable feedback, and progress tracking.

Our mission is to help people communicate more effectively and confidently through accessible, personalized speaking practice.

## Core Features

- **Authentication** — Sign in using a Google account.
- **Personalized Onboarding** — Identify speaking goals, upcoming events, and individual challenges.
- **Smart Planner** — Personalized preparation schedules based on upcoming events.
- **Speaking Simulation** — Practice answering questions through voice recordings.
- **AI Speech Analysis** — Evaluate speaking performance and answer quality.
- **Personalized Feedback** — Receive actionable suggestions for improvement.
- **Progress Tracking** — Monitor speaking performance and practice history.
- **User Profile** — Manage account information and preferences.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React |
| Language | TypeScript |
| Build Tool | Vite |
| Styling | Tailwind CSS |
| Backend (planned) | Supabase |
| Database (planned) | PostgreSQL |
| Authentication (planned) | Supabase Auth |
| AI Analysis (planned) | Speech-to-Text & LLM API |
| Version Control | GitHub |

## Getting Started

### Prerequisites

- Node.js
- npm
- Git

### Installation

Clone the repository:

    git clone https://github.com/aprilivaldy/noeeum-web.git

Navigate to the project directory:

    cd noeeum-web

Install dependencies:

    npm ci

Start the development server:

    npm run dev

Open the local URL displayed in your terminal.

### Production Build

    npm run build

## Project Structure

    noeeum-web/
    ├── src/
    │   ├── components/
    │   ├── data/
    │   ├── pages/
    │   ├── styles/
    │   ├── App.tsx
    │   ├── index.css
    │   └── main.tsx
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
- [ ] Backend integration
- [ ] Google Authentication
- [ ] Audio recording and processing
- [ ] AI analysis and personalized feedback
- [ ] User acceptance testing
- [ ] MVP deployment

The current version is a frontend prototype using mock data. Backend services and AI-powered features are under development.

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
