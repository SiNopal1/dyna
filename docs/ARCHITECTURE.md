# Architecture & Database Design — Dyna

## 1. High-Level Architecture

Dyna separates presentation, domain logic, and server-authoritative persistence so a future native mobile app can share the same domain rules and Supabase RPCs/API contracts:

- **`src/lib/game-engine/` (Pure TypeScript Domain Engine):** Zero DOM/Next.js dependencies. Houses `gameConfig.ts`, `scoring.ts`, `superpowers.ts`, `progression.ts`, and `questionImportSchema.ts`.
- **`src/app/api/v1/` (Next.js Route Handlers):** Versioned REST endpoints for question banks, question CRUD, JSON import validation, AI Skill download, single-player sessions, user profile, and PvP room actions.
- **Supabase PostgreSQL + RLS + `SECURITY DEFINER` RPCs:**
  - Non-owners never read `public.questions` directly (protecting `correct_option_ids`).
  - `profiles.total_xp` and `profiles.level` are protected by a `BEFORE UPDATE` trigger (`protect_profile_progression`) and only updated transactionally inside server-authoritative completion RPCs (`submit_session_answer`, `pvp_finalize_room_internal`) with `xp_awarded` idempotency guards.
  - Guest tokens for PvP rooms are isolated in `public.pvp_participant_secrets` with no public `SELECT` policy so Realtime broadcasts never leak tokens.

## 2. Database Schema Summary

- **`profiles`**: `id (PK -> auth.users)`, `username (unique)`, `total_xp`, `level`, timestamps.
- **`question_banks`**: `id`, `owner_id`, `is_seeded`, `author_label`, `title`, `description`, `visibility (PRIVATE|PUBLIC|UNLISTED)`, `share_code (unique)`, `question_count`, timestamps.
- **`tags`**, **`question_bank_tags`**, **`question_tags`**: Flexible non-hierarchical keyword organization.
- **`questions`**: `id`, `bank_id`, `type (MULTIPLE_CHOICE|MULTIPLE_SELECTION|TRUE_FALSE)`, `prompt`, `options (jsonb)`, `correct_option_ids (jsonb)`, `explanation`, `difficulty (EASY|MEDIUM|HARD)`, `content_hash`, `order_index`.
- **`game_sessions`** & **`session_answers`**: Server-authoritative single-player & PvP history records, per-answer breakdowns, superpower state, and idempotent `xp_awarded`.
- **`pvp_rooms`**, **`pvp_participants`**, **`pvp_participant_secrets`**, **`pvp_round_answers`**: Synchronized 2-player PvP state streamed via Supabase Realtime (`postgres_changes` + Presence).

## 3. API Endpoints (`/api/v1`)

| Method & Path | Auth | Description |
| :--- | :--- | :--- |
| `GET /api/v1/ai-skill/download` | Public | Downloads `dyna-question-generator-skill.md`. |
| `GET /api/v1/banks` | Public (`scope=public`) / User (`scope=mine`) | Paginated bank listing with search (`q`) and keyword (`tag`). |
| `POST /api/v1/banks` | Authenticated | Creates a question bank with custom tags and visibility. |
| `GET/PATCH/DELETE /api/v1/banks/[id]` | Owner only | Fetches paginated bank questions, updates metadata, or deletes bank. |
| `POST /api/v1/banks/[id]/questions` | Owner only | Adds a question (MC, MS, or TF). |
| `GET/PATCH/DELETE /api/v1/banks/[id]/questions/[qid]` | Owner only | Reads, updates, or deletes a question. |
| `POST /api/v1/banks/[id]/import` | Owner only | Validates Schema v1.0.0 JSON (`previewOnly: true`) or imports questions. |
| `POST /api/v1/sessions` | Public / Guest / User | Starts a server-authoritative single-player session. |
| `GET /api/v1/sessions/[sessionId]` | Session Owner / Guest Token | Returns current sanitized question and superpower state. |
| `POST /api/v1/sessions/[sessionId]/superpower` | Session Owner / Guest Token | Activates `STREAK_BOOST`, `DOUBLE_POINTS`, or `SCORE_BOOST`. |
| `POST /api/v1/sessions/[sessionId]/answer` | Session Owner / Guest Token | Evaluates answer, updates score/streak/cooldowns, awards XP if final. |
| `GET /api/v1/sessions/[sessionId]/results` | Session Owner / Guest Token | Returns session summary and explanation breakdown. |
| `GET /api/v1/profile` | Authenticated | Returns XP/level progress, stats, and paginated gameplay history. |
| `POST /api/v1/pvp/rooms` | Guest / User | Creates a 2-player PvP room with a 6-character room code. |
| `POST /api/v1/pvp/rooms/join` | Guest / User | Joins or reconnects to a PvP room. |
| `GET /api/v1/pvp/rooms/[roomCode]` | Public Room State | Returns sanitized PvP state, scores, round answers, and post-round reveals. |
| `POST /api/v1/pvp/rooms/[roomCode]/action` | Participant | Dispatches `ready`, `superpower`, `answer`, `advance`, `connection`, `leave`. |
