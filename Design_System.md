# Tibb (طب) Design System

## 1. 60-30-10 Color Architecture (Light-First Soft Lavender & Matte Plum)
- **60% Canvas & Calm Background:** `#F7F5FC` (soft lavender-tinted white)
- **30% Card Surfaces & Anchors:** `#FFFFFF` elevated cards with `#EAE4F5` hairline borders and `#2C194D` deep matte plum hero/feature cards.
- **10% Interactive Accent & Focus:** `#3E236E` / `#4A2B7A` plum action pills, `#F0EBFB` active tint, `#1E1533` primary ink, `#625877` muted ink.
- **Semantic Medical States:**
  - Emergency Red: `#DC2626` (high-contrast alert banners and 1122 SOS actions)
  - Urgent Amber: `#B45309` / `#FFFBEB` (same-day clinical review)
  - Safe Green: `#047857` / `#ECFDF5` (supportive home care verified)
- **Optional Dark Mode:** Deep plum night surface (`#140C26` canvas, `#1F1338` cards, `#F5F2FA` primary text, `#B8A6E8` accent).

## 2. Typography (100% Local Self-Hosted Fonts)
- Display / Editorial Headlines: `Fraunces` (tight tracking `-0.02em`, used sparingly for hero & screen titles)
- Body & UI Controls: `Plus Jakarta Sans` (`14px`–`16px` readable baseline, compact card labels)
- Clinical Readings & Timers: `JetBrains Mono` (`tabular-nums` for BP, sugar, timers, km, steps)
- Urdu Nastaliq Support: `Noto Nastaliq Urdu` with generous `1.9` line-height in RTL containers.

## 3. Faceless Matte Clay Art Direction
- Custom lightweight inline SVG matte 3D clay shapes (sun-over-pebble, crescent moon-over-pebble, stacked zen stones, smooth flame, open botanical book, and strictly faceless seated grounding figure).
- Strict rule: Zero eyes, mouths, or facial features on human figures. Zero emojis anywhere in UI chrome.

## 4. Layout, UX Laws & 10 Animation Rules
- **Short Scannable Copy:** Concise headings and clear action phrases; heavy explanations live inside clean expandable cards or modals.
- **Touch & Mobile Ergonomics:** All interactive controls >= `44px` height; mobile bottom navigation capped at `<= 5` primary destinations.
- **10 Motion Rules:**
  1. `50ms` staggered entry on stacked lists.
  2. `200ms` ease slide/fade on dropdowns and accordions.
  3. Modal scale `0.95 -> 1.00` over `200ms` ease-out.
  4. Tactile button press `scale(0.97)` on pointer active.
  5. Exit transitions faster (`140ms`) than entrances (`220ms`).
  6. GPU-composited `transform` and `opacity` transitions only.
  7. Respect `prefers-reduced-motion` cleanly across all CSS and animated pacers.
  8. No continuous decorative pulsing animations (breathing/CPR pacers animate only when user starts them).
