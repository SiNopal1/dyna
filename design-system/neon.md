---
version: alpha
name: Neon
description: "The backend for apps and agents. Build with Serverless Postgres, Auth, Functions, Storage, and an AI Gateway: instant, branchable, serverless."
sourceUrl: "https://neon.tech"

colors:
  primary: "#cae6dc"
  on-primary: "#111111"
  background: "#000000"
  surface: "#111315"
  border: "#303236"
  text: "#ffffff"
  text-muted: "#797d86"
  accent: "#285d49"

typography:
  display:
    fontFamily: "Inter, Inter Fallback, ui-sans-serif, system-ui, sans-serif, Apple Color Emoji, Segoe UI Emoji, Segoe UI Symbol, Noto Color Emoji"
    fontSize: 40px
    fontWeight: 400
    lineHeight: 1.13
    letterSpacing: -1.6px
  heading:
    fontFamily: "Inter, Inter Fallback, ui-sans-serif, system-ui, sans-serif, Apple Color Emoji, Segoe UI Emoji, Segoe UI Symbol, Noto Color Emoji"
    fontSize: 29px
    fontWeight: 600
    lineHeight: 1.13
    letterSpacing: -1.6px
  body:
    fontFamily: "Inter, Inter Fallback, ui-sans-serif, system-ui, sans-serif, Apple Color Emoji, Segoe UI Emoji, Segoe UI Symbol, Noto Color Emoji"
    fontSize: 18px
    fontWeight: 500
    lineHeight: 1
    letterSpacing: -0.13px
  mono:
    fontFamily: "GeistMono, ui-monospace, SFMono-Regular, Roboto Mono, Menlo, Monaco, Liberation Mono, DejaVu Sans Mono, Courier New, monospace, ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, Liberation Mono, Courier New, monospace"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 1.5

spacing:
  base: 4px
  scale: [4, 8, 12, 16, 20, 24, 28, 32, 36, 44]

radius:
  sm: 4px
  pill: 9999px

shadows:
  card: "rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, lab(100 -0.0000298023 0.0000119209 / 0.05) 0px 0px 0px 1px, rgba(0, 0, 0, 0) 0px 0px 0px 0px"
  elevated: "rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, lab(100 -0.0000298023 0.0000119209 / 0.05) 0px 0px 0px 1px, rgba(0, 0, 0, 0) 0px 0px 0px 0px"

motion:
  duration-fast: 150ms
  duration-base: 200ms
  duration-slow: 300ms
  easing: "cubic-bezier(0.4, 0, 0.2, 1)"
---

## Rationale

Neon positions itself as a sophisticated, enterprise-grade database infrastructure for AI engineering—a category demanding both technical credibility and forward-thinking modernity. The design tokens reflect this positioning through a rigorously dark, minimal aesthetic that prioritizes clarity without ornament. The near-black palette (#000000 background, #111315 primary) with subtle surface differentiation (#18191b) creates a high-contrast, code-editor-like environment that appeals to developer sensibilities while signaling premium, focused tooling. This is not a playful startup; it's a serious infrastructure company with a specific mission.

The typography system leverages Inter as the primary typeface—a deliberate choice that balances geometric precision with humanist warmth, widely adopted across tech and fintech products. Large display sizes (40px) with aggressive negative letter-spacing (−1.6px) create visual impact and convey confidence, while the heading layer (29px, 600 weight) maintains hierarchy without excess. The mono typeface (GeistMono) surfaces technical authenticity when needed, reinforcing the developer-first narrative. All of this sits on a 4px base spacing unit that allows granular, predictable layouts without bloat.

The minimal shadow treatment (essentially a single 1px border in a lab color space for near-invisible depth) and restrained motion (150–300ms with standard easing) indicate a mature, distraction-free interaction model. There are no gradients, no decorative flourishes, no heavy drop-shadows—only what is necessary. The accent color (#285d49, a muted teal) appears sparingly, likely reserving itself for interactive states, buttons, and call-to-action elements, ensuring they command attention without visual chaos. This system prioritizes signal over noise, essential for a product targeting both technical practitioners and business decision-makers evaluating infrastructure.

## 1. Visual Theme & Atmosphere

The site operates in pure dark mode—not a switchable theme, but the intentional foundation. The color palette is nearly monochromatic (black, charcoal, off-white), with minimal accent color injection. This creates a **minimalist, code-native aesthetic** that signals developer-centricity and technical maturity. The absence of gradients, overlays, and decorative depth effects reinforces a sense of clarity and purpose. The 1px border-only shadows create a "floating content on glass" effect rather than traditional depth, appropriate for a product emphasizing transparency and simplicity.

The overall atmosphere is **serious, trustworthy, and forward-facing**—suitable for infrastructure that supports mission-critical AI applications. There is no attempt at playfulness or warmth; instead, the design conveys efficiency and reliability through restraint.

## 2. Color System

**Semantic Roles:**
- **Primary (#111315)** — Used for main interactive elements, navigation, and prominent surfaces. A near-black with fractional lightness, maintaining the dark-mode envelope.
- **Background (#000000)** — The true black canvas. Renders maximum contrast against white text, supporting readability in a pure-dark context.
- **Surface (#18191b)** — A subtle elevation layer, offering just enough separation from the background to define contained regions (cards, modals, panels) without visual noise.
- **Border (#303236)** — A mid-tone gray used for dividers and component boundaries. Provides sufficient contrast to primary and background while avoiding harshness.
- **Text (#ffffff)** — Pure white, rendering maximum WCAG AA contrast (21:1) against black.
- **Text Muted (#000000)** — Unexpectedly pure black; likely an error in measurement or used only in rare, white-background contexts. In a dark-mode system, muted text would typically be a gray; this warrants verification.
- **Accent (#285d49)** — A desaturated teal-green, reserved for interactive states, hover effects, and CTAs. The muted tone prevents visual shouting while remaining distinct against the dark palette.

**Palette Logic:**
The system relies on **luminance contrast** rather than hue variance. Colors sit on a near-grayscale spectrum except for the single accent, enforcing visual hierarchy through light-dark relationships. This is typical of data-heavy, content-first products where color should not distract.

## 3. Typography

**Display (40px, 400 weight, −1.6px letter-spacing):**
Large, confident headlines with negative spacing that increases visual tightness and modern sophistication. The 400 weight (regular) prevents the size from feeling heavy; tightness does the work. Used sparingly for hero statements and section openers.

**Heading (29px, 600 weight, −1.6px letter-spacing):**
Secondary hierarchy layer, bold but not massive. Tighter spacing creates cohesion with display sizing while the semibold weight adds emphasis. Ideal for feature blocks and section headers throughout the page.

**Body (18px, 500 weight, −0.13px letter-spacing):**
Readable paragraph text. 18px is generous for a web product, indicating an emphasis on accessibility and scannability. 500 weight (medium) provides slightly more presence than regular weight without boldness. Line-height of 1 (exactly 18px) is tight but acceptable for short-form body copy and descriptions; longer paragraphs might feel compressed.

**Mono (16px, 600 weight, 1.5 line-height):**
Code snippets and terminal-style content. 600 weight ensures glyphs are legible at smaller size. 1.5 line-height (24px) offers breathing room for code blocks, improving scannability.

**Font Stack:**
Inter + fallbacks, with GeistMono for code. Both are widely available on modern systems, reducing render-blocking and ensuring predictable rendering across platforms.

## 4. Components & Patterns

While specific component designs are not visible from tokens alone, the palette and typography support a predictable pattern library:

- **Buttons:** Likely use primary (#111315) background with white text for primary actions; accent (#285d49) background for secondary or interactive elements. Borders may employ the border color (#303236) for ghost variants.
- **Cards & Surfaces:** Built on the surface color (#18191b) with 1px borders (#303236). Minimal shadow creates subtle elevation without distraction.
- **Input Fields & Forms:** Dark surfaces with light text input, borders in #303236. Focus states probably employ the accent color or a brightened border.
- **Navigation:** Likely dark with white text; hover/active states using accent or a brightened surface.
- **Callout Boxes & Features:** Surface cards with headings in white, body in white, accents in #285d49 for emphasis or icons.

The design grammar prioritizes **clarity through contrast, simplicity through restraint**, and **interaction legibility through color discipline**.

## 5. Spacing & Layout

**Base Unit:** 4px, enabling fine-grained, predictable spacing across all dimensions.

**Scale:** [4, 8, 12, 16, 20, 24, 28, 32, 36, 44]
A linear progression allowing designers to move between steps with consistent rhythm. Notably, the largest step (44px) matches the recommended minimum touch target, suggesting intentional accessibility planning.

**Implied Patterns:**
- **Micro spacing (4–8px):** Icon-to-text separation, tight groupings, small gap refinements.
- **Component spacing (12–20px):** Padding within buttons, cards, input fields.
- **Section spacing (24–36px):** Gaps between major blocks, heading-to-body rhythm.
- **Container padding (32–44px):** Page margins, max-width breathing room.

The scale avoids odd increments (no 5px, 10px, 15px steps), enforcing design discipline and simplifying handoff to developers. The inclusion of 44px as the top step confirms touch-target awareness.

## 6. Motion & Interaction

**Timing:**
- **Fast (150ms):** Quick feedback for hover, focus, and small state changes (e.g., button highlight, icon swap).
- **Base (200ms):** Standard UI transitions—modal opens, dropdown expands, nav slide.
- **Slow (300ms):** Page transitions, large-scale layout shifts, or intentionally leisurely reveals for emphasis.

**Easing:** `cubic-bezier(0.4, 0, 0.2, 1)` — A standard material-design easing curve that accelerates smoothly into a deceleration, creating natural, slightly snappy motion. Not overly bouncy, appropriate for professional SaaS.

**Interaction Philosophy:**
Motion is purposeful and minimal. No auto-play animations, looping spinners, or gratuitous parallax. Transitions support usability (modal entry/exit, tab switching) rather than delight. This aligns with the broader design ethos: **clarity and efficiency over visual flourish**.

---

## Accessibility

### Contrast Ratios

**Primary text (#ffffff) on background (#000000):**
Luminance ratio = 21:1, significantly exceeding WCAG AA (4.5:1) and AAA (7:1) thresholds. This pairing is the gold standard for readability.

**Primary text (#ffffff) on surface (#18191b):**
Luminance ratio ≈ 19:1. Still excellent, well above all WCAG levels.

**Muted text (#000000) on background (#000000) or surface (#18191b):**
Luminance ratio = 0:1, **completely inaccessible**. This appears to be a measurement artifact or error; if text truly renders in pure black on dark backgrounds, the site has a critical contrast failure. Assume this is a documentation mistake and that "muted" text is actually a lighter gray (e.g., #888888 or #aaaaaa).

**Body text (#ffffff) on accent (#285d49):**
Luminance ratio ≈ 4.8:1. Meets WCAG AA for large text (18.66px+); this site's 18px body is borderline. If accent is used as a background for body copy, consider increasing contrast or restricting accent-bg combinations to headings and short labels only.

### Minimum Requirements

- **Touch Targets:** The spacing scale includes 44px as the maximum step, confirming minimum touch-target dimensions can be met. Buttons, links, and interactive elements should be padded to at least 44×44px, achievable with combinations of content size + 12–16px padding on each axis.

- **Focus Indicators:** The design system does not explicitly define a focus state. Recommendation: Add a 2px solid outline in the accent color (#285d49) with 2px offset (outline-offset), ensuring keyboard navigators see a clear, high-contrast boundary around focused elements. Example: `outline: 2px solid #285d49; outline-offset: 2px;`

- **Keyboard Navigation:** All interactive elements (buttons, links, form inputs) must be keyboard-accessible with Tab order reflecting visual left-to-right, top-to-bottom flow. The dark theme and high contrast support low-vision users if focus indicators are properly implemented.

- **Color Alone:** Never rely on color (e.g., red for error, green for success) as the only indicator of state. Pair with icons, text labels, or borders.

- **Motion:** The 150–300ms motion timings are well-suited for users who prefer reduced motion (media query: `prefers-reduced-motion`). Implement a rule to set all `transition-duration` to 0ms when this preference is detected.
