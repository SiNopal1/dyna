# Dyna AI Skill Guide

Dyna does not require users to connect paid LLM API keys. Instead, users download a standalone Markdown AI Skill from `/ai-skill` (or `GET /api/v1/ai-skill/download`).

## Workflow

1. Download `dyna-question-generator-skill.md` from Dyna (`/ai-skill`).
2. Upload the Markdown Skill file and your lecture notes, PDF, or textbook excerpt to any compatible AI chatbot (ChatGPT, Claude, Gemini, etc.).
3. Ask the chatbot to generate questions (for example: *"Using the attached Dyna skill, create 15 mixed-difficulty questions from chapter 4."*).
4. Save the chatbot's generated `.json` file.
5. In Dyna, open your target question bank, click **Import JSON**, upload the file, inspect the **Import Preview**, and confirm.

## LaTeX Math Support

Questions, answer options, and explanations support LaTeX math rendered with KaTeX:
- Wrap inline math in `$...$` (for example, `$x^2 + y^2 = r^2$` or `$\\frac{a}{b}$`).
- Display equations in `question` or `explanation` may use `$$...$$`.
- In `.json` files, escape backslashes as `\\` (for example, `"$\\frac{1}{2}$"`). Use `\\$` inside JSON strings for literal currency dollar signs.

The Skill source lives in `src/lib/aiSkillContent.ts`.
