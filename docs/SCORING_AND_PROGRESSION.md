# Scoring, Superpowers & Progression Formulas

All constants are centralized in `src/lib/game-engine/gameConfig.ts` and mirrored in PostgreSQL (`compute_question_score_internal`, `compute_level_from_xp`).

## 1. Question Correctness & Partial Credit

- **Multiple Choice / True or False:** `r = 1` on exact match, `0` otherwise.
- **Multiple Selection:** Precision-penalized partial credit:
  $$r = \max\!\left(0,\ \frac{\text{correctSelected} - \text{wrongSelected}}{\text{totalCorrect}}\right)$$
  Randomly selecting all options reduces `r` and never outperforms exact selection.

## 2. Points Formula

- **Base Points:** `100 × difficultyMultiplier` (`EASY: 1.0`, `MEDIUM: 1.15`, `HARD: 1.3`).
- **Speed Bonus (timed mode only, when `r > 0`):**
  $$\text{speedBonus} = \text{round}\!\left(50 \times \frac{\max(0,\ \text{timeLimitMs} - \text{responseTimeMs})}{\text{timeLimitMs}}\right)$$
- **Streak Rules:**
  - Full correct (`r === 1`): `streak += (streakBoostActive ? 2 : 1)`
  - Partial credit (`0 < r < 1`): streak is **held** (unchanged)
  - Zero (`r === 0`): `streak = 0`
  - **Streak Multiplier:** $\min(2.0,\ 1.0 + 0.10 \times \text{newStreak})$
- **Superpower Multiplier:** Product of active multipliers (`Double Points 2.0 × Score Boost 1.5 = 3.0x`).
- **Final Question Points:**
  $$\text{points} = \text{round}\!\left(r \times (\text{basePoints} + \text{speedBonus}) \times \text{streakMultiplier} \times \text{superpowerMultiplier}\right)$$

## 3. Superpowers (Always Free, Simultaneous, Independent Cooldowns)

| Superpower | Effect | Scope | Cooldown |
| :--- | :--- | :--- | :--- |
| **Streak Boost** | Adds `+2` streak instead of `+1` on next full-correct answer | Next 1 answered question | 3 questions |
| **Double Points** | Multiplies eligible points by `2.0x` | Next 1 answered question | 4 questions |
| **Score Boost** | Multiplies eligible points by `1.5x` | Next **15 seconds** (server-stamped) | 5 questions (after expiry) |

## 4. XP & Level Curve

- **XP Earned (Authenticated users only; Guests earn 0):**
  $$\text{xpEarned} = \text{round}(\text{totalScore} \times 0.25) + (\text{correctCount} \times 10) + 25\ (\text{completion}) + 30\ (\text{PvP win})$$
- **XP Required for Level $L \to L+1$:**
  $$\text{xpForNextLevel}(L) = 100 + (L - 1) \times 50 + (L - 1)^2 \times 15$$
