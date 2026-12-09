# Dyna AI Skill Guide

Dyna does not require users to connect paid LLM API keys. Instead, users download a standalone Markdown AI Skill from `/ai-skill` (or `GET /api/v1/ai-skill/download`).

## Workflow

1. Download `dyna-question-generator-skill.md` from Dyna (`/ai-skill`).
2. Upload the Markdown Skill file and your lecture notes, PDF, or textbook excerpt to any compatible AI chatbot (ChatGPT, Claude, Gemini, etc.).
3. Ask the chatbot to generate questions (for example: *"Using the attached Dyna skill, create 15 mixed-difficulty questions from chapter 4."*).
4. Save the chatbot's generated `.json` file.
5. In Dyna, open your target question bank, click **Import JSON**, upload the file, inspect the **Import Preview**, and confirm.

The Skill source lives in `src/lib/aiSkillContent.ts`.
