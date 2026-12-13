---
name: Calm Ledger
colors:
  surface: '#f8f9ff'
  surface-dim: '#d0dbed'
  surface-bright: '#f8f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#eff4ff'
  surface-container: '#e6eeff'
  surface-container-high: '#dee9fc'
  surface-container-highest: '#d9e3f6'
  on-surface: '#121c2a'
  on-surface-variant: '#3c4a42'
  inverse-surface: '#27313f'
  inverse-on-surface: '#eaf1ff'
  outline: '#6c7a71'
  outline-variant: '#bbcabf'
  surface-tint: '#006c49'
  primary: '#006c49'
  on-primary: '#ffffff'
  primary-container: '#10b981'
  on-primary-container: '#00422b'
  inverse-primary: '#4edea3'
  secondary: '#006c4a'
  on-secondary: '#ffffff'
  secondary-container: '#82f5c1'
  on-secondary-container: '#00714e'
  tertiary: '#a43a3a'
  on-tertiary: '#ffffff'
  tertiary-container: '#fc7c78'
  on-tertiary-container: '#711419'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#6ffbbe'
  primary-fixed-dim: '#4edea3'
  on-primary-fixed: '#002113'
  on-primary-fixed-variant: '#005236'
  secondary-fixed: '#85f8c4'
  secondary-fixed-dim: '#68dba9'
  on-secondary-fixed: '#002114'
  on-secondary-fixed-variant: '#005137'
  tertiary-fixed: '#ffdad7'
  tertiary-fixed-dim: '#ffb3af'
  on-tertiary-fixed: '#410005'
  on-tertiary-fixed-variant: '#842225'
  background: '#f8f9ff'
  on-background: '#121c2a'
  surface-variant: '#d9e3f6'
typography:
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 36px
    fontWeight: '700'
    lineHeight: 44px
    letterSpacing: -0.02em
  headline-lg-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 28px
    fontWeight: '700'
    lineHeight: 36px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
    letterSpacing: -0.015em
  headline-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
    letterSpacing: -0.01em
  title-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 24px
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  label-lg:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 20px
  label-md:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
  caption:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1.5rem
  margin: 2rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2.5rem
---

## Brand & Style

This design system supports an automated personal finance tracking platform built around conversational interaction. The aesthetic is humanized, simple, and clean—replacing intimidating spreadsheets with the warmth and ease of a friendly chat.

- **Target Audience:** Everyday individuals seeking effortless, stress-free visibility into their spending, savings, and financial habits.
- **Emotional Response:** Calm, clarity, and reassurance. Financial data should feel approachable and encouraging rather than clinical or judgmental.
- **Design Style:** A blend of **Minimalism** and **Modern Softness**. Generous whitespace, crisp white card surfaces, and familiar chat-bubble metaphors reduce cognitive load, while soft rounded corners and gentle shadows create an inviting, tactile digital space.

## Colors

The palette pairs a warm, paper-like canvas with calming emerald accents to evoke financial health and stability.

- **Canvas & Surfaces:** Use warm off-white (`#FAF9F6`) as the primary application background to soften screen glare. Layer crisp white (`#FFFFFF`) cards and chat containers on top to establish clear content boundaries.
- **Primary & Secondary Accents:** Soft emerald (`#10B981`) serves as the primary action color for key buttons, positive financial indicators, and active states. Use deeper emerald (`#059669`) for hover states, pressed interactions, and high-emphasis text links.
- **Typography & Borders:** Warm charcoal (`#1F2937`) provides high-contrast, comfortable reading for primary text and balances. Use subtle slate (`#6B7280`) for timestamps, secondary metadata, and helper text, paired with soft neutral borders (`#E5E7EB`) to gently separate list items and input fields.
- **Semantic Restraint:** Reserve vibrant reds or ambers strictly for budget alerts or expense anomalies; keep everyday transaction categorization in muted, harmonious tones.

## Typography

The typographic hierarchy balances friendly warmth with crisp numerical legibility.

- **Headlines (`Plus Jakarta Sans`):** Rounded, geometric letterforms give section headers, greeting banners, and balance summaries an approachable, human tone.
- **Body & UI (`Inter`):** Clean, neutral proportions ensure effortless scanning of chat messages, transaction descriptions, and form labels.
- **Tabular Numerals:** Enable `tabular-nums` (`font-variant-numeric: tabular-nums`) on all currency amounts, balances, and dates so financial figures align vertically in lists and summary cards.

## Layout & Spacing

The layout is designed for desktop web with a clean, responsive structure that prioritizes breathing room and focused reading.

- **Grid & Container:** Use a 12-column fluid grid constrained to a maximum width of `1280px` on desktop, centered on the `#FAF9F6` canvas. A typical desktop workspace pairs a primary conversational feed (7–8 columns) with a contextual financial summary sidebar (4–5 columns).
- **Spacing Rhythm:** Generous padding (`space-lg` to `space-xl`) inside cards and around page sections prevents financial data from feeling cramped. Use `space-sm` and `space-md` for tight groupings like chat message stacks and transaction rows.
- **Responsive Adaptation:**
  - **Desktop (`>= 1024px`):** Side-by-side chat and summary panels with `2rem` outer margins and `1.5rem` gutters.
  - **Tablet (`768px – 1023px`):** Collapse the sidebar into a top summary strip or slide-over drawer; maintain `1.5rem` margins.
  - **Mobile (`< 768px`):** Single-column full-width layout with `1rem` outer margins, prioritizing the chat stream and a sticky bottom composer.

## Elevation & Depth

Visual hierarchy relies on a combination of **tonal layering**, **low-contrast outlines**, and **subtle ambient shadows** rather than heavy drop shadows.

- **Tonal Layering:** The `#FAF9F6` background establishes the base plane. Primary content cards, chat containers, and input bars sit on `#FFFFFF` surfaces, creating immediate figure-ground separation.
- **Ambient Shadows:** Apply soft, diffused shadows (`0 4px 16px -2px rgba(31, 41, 55, 0.05)`) to floating cards, dropdown menus, and active chat composers. Shadows should feel like gentle ambient light rather than stark elevation.
- **Low-Contrast Outlines:** Pair `#FFFFFF` cards with a crisp `1px solid #E5E7EB` border to maintain clean edges on high-DPI displays without visual heaviness.

## Shapes

A soft, rounded shape language reinforces the friendly, conversational nature of the platform.

- **Cards & Containers:** Use `16px` (`1rem`) border radius for primary dashboard cards, modal dialogs, and summary panels.
- **Inputs & Buttons:** Use `12px` (`0.75rem`) for text inputs, dropdowns, and standard buttons to maintain a cohesive, approachable silhouette.
- **Chat Bubbles & Pills:** Use `16px` corners on chat bubbles with a slightly tighter `4px` corner on the sender's tail side. Use full pill rounding (`9999px`) for quick-reply chips, category badges, and status indicators.

## Components

- **Buttons:**
  - *Primary:* Solid `#10B981` background with `#FFFFFF` text, `12px` radius, and `#059669` on hover.
  - *Secondary:* `#FFFFFF` background with `1px solid #E5E7EB` border and `#1F2937` text; subtle `#FAF9F6` fill on hover.
  - *Ghost:* Transparent background with `#6B7280` text for low-priority actions.
- **Chat Bubbles:**
  - *Assistant / System:* `#FFFFFF` background with `1px solid #E5E7EB` border, `#1F2937` text, and `16px` rounded corners (top-left `4px`).
  - *User:* Soft emerald tint (`#ECFDF5`) or `#10B981` with `#FFFFFF` text, aligned right, `16px` rounded corners (bottom-right `4px`).
- **Chips (Quick Replies & Categories):** Pill-shaped (`9999px`), `1px solid #E5E7EB` border, `#FFFFFF` background, and `12px` `Inter` medium text. Active or selected chips use `#ECFDF5` fill with `#059669` text.
- **Input Fields & Chat Composer:** `#FFFFFF` surface, `1px solid #E5E7EB` border, `12px` radius, and `14px`–`16px` internal padding. Focus states transition smoothly to a `#10B981` border with a subtle `0 0 0 3px rgba(16, 185, 129, 0.12)` ring.
- **Cards:** `#FFFFFF` background, `16px` radius, `1px solid #E5E7EB` border, ambient shadow, and `24px` (`space-lg`) internal padding.
- **Lists (Transaction Rows):** Clean horizontal rows separated by `1px solid #E5E7EB` dividers. Include a soft category icon badge on the left, merchant/note in `#1F2937`, timestamp in `#6B7280`, and right-aligned tabular currency amounts.
- **Checkboxes & Radio Buttons:** `18px` controls with `1px solid #E5E7EB` borders. Checked states fill with `#10B981` and crisp `#FFFFFF` indicators.