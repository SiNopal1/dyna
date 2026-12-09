# Dyna — Gamified Academic Learning Platform

**Dyna** is a learning-first gamified quiz platform built for university students. It combines explanation-driven active recall, user-generated question banks organized by custom keywords, a zero-API downloadable AI Skill for generating validated JSON question packs, strategic stackable superpowers, XP/level progression, and synchronized real-time 2-player PvP.

## Tech Stack

- **Framework:** Next.js 15 (App Router, TypeScript, React 19) — deployable directly to **Vercel**
- **Styling:** Tailwind CSS v4
- **Database, Auth & Realtime:** Supabase (PostgreSQL 17, Row-Level Security, `SECURITY DEFINER` RPCs, `@supabase/ssr`, Supabase Realtime + Presence)
- **Validation & Testing:** Zod, Vitest

## Local Setup & Installation

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and fill in your Supabase URL and Anon/Publishable key:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
   ```
3. **Database migrations:**
   Apply the Supabase SQL migrations (`001_core_schema`, `002_rls_and_core_rpcs`, `003_pvp_rpcs`, `004_seed_public_banks`, `005_harden_rpc_and_pvp_privacy`) against your Supabase project.
4. **Run development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).
5. **Run tests & production build:**
   ```bash
   npm test
   npm run typecheck
   npm run build
   ```

## Environment Variables

| Variable | Required | Description |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Your Supabase project API URL. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Supabase public anon/publishable key (safe for browser/SSR when paired with RLS + RPCs). |

## Deploying to Vercel

1. Connect the repository to **Vercel** (Framework Preset: **Next.js**).
2. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in Vercel Project Environment Variables.
3. Deploy — no Docker or custom server required.

## Documentation

- [Architecture & Database Schema](docs/ARCHITECTURE.md)
- [JSON Import Schema v1.0.0](docs/JSON_SCHEMA_V1.md)
- [Scoring, Superpowers & XP Progression](docs/SCORING_AND_PROGRESSION.md)
- [AI Skill Guide](docs/AI_SKILL_GUIDE.md)
