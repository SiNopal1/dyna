# Dyna JSON Import Schema (`v1.0.0`)

Defined and validated in `src/lib/game-engine/questionImportSchema.ts`.

## Limits
- Maximum file size: **2 MB**
- Maximum questions per import: **200**
- Required `schemaVersion`: `"1.0.0"`

## Top-Level Structure

| Field | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `schemaVersion` | `"1.0.0"` | Yes | Schema version identifier. |
| `bank` | Object | No | Optional `{ title, description, keywords[] }`. Bank keywords merge into the target bank. |
| `questions` | Array | Yes | 1–200 question objects. |

## Question Object

| Field | Type | Required | Rules |
| :--- | :--- | :--- | :--- |
| `type` | `"multiple_choice" \| "multiple_selection" \| "true_false"` | Yes | Exact lowercase enum. |
| `question` | `string` | Yes | 3–2000 characters. |
| `options` | `Array<{ id: string, text: string }>` | Conditional | MC: 2–8 options; MS: 3–8 options; TF: optional (defaults to `true`/`false`). Unique IDs required. |
| `correctAnswers` | `string[]` | Yes | Must reference valid `options[].id`. MC/TF require length `1`. MS requires `>= 1` and `< options.length`. |
| `explanation` | `string` | Yes | Minimum 5 characters. Required for learning feedback. |
| `keywords` | `string[]` | Yes | 1–10 tags; normalized to lowercase hyphenated slugs. |
| `difficulty` | `"easy" \| "medium" \| "hard"` | No | Optional difficulty multiplier selector. |

## LaTeX Notation
`question`, `options[].text`, and `explanation` support KaTeX LaTeX expressions delimited by `$...$` (inline math) or `$$...$$` (display math in `question` and `explanation`). In JSON strings, escape backslashes as `\\` (e.g. `"$\\frac{1}{2}$"`), and escape literal dollar signs as `\\$`.

## Duplicate Detection
Each question is fingerprinted via `normalizePromptForHash(type, question)` and checked both within the uploaded JSON file and against existing questions in the target bank. Users can inspect duplicates in the Import Preview and choose whether to skip or include them.
