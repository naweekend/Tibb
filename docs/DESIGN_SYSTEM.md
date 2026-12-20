# Design System

A calm, light-first lavender and matte-plum interface with an optional dark theme. Emergency states are the only places that use strong red.

## 1. Colour (60-30-10)

| Role | Share | Light | Dark |
|---|---|---|---|
| Canvas | 60% | `#F7F5FC` | `#140C26` |
| Surfaces and cards | 30% | `#FFFFFF`, border `#EAE4F5`, feature cards `#2C194D` | `#1F1338`, border `rgba(212,196,245,.16)` |
| Accent and actions | 10% | `#4A2B7A`, CTA `#2C194D` | `#B79CEF`, CTA `#FFFFFF` |
| Ink / muted ink | text | `#22143A` / `#6A5D85` | `#F5F2FB` / `#B8ABD4` |

Semantic medical states:

| State | Meaning | Colour |
|---|---|---|
| Emergency | RED tier, Rescue 1122 | crimson `#D92D45` (light), `#F04458` (dark) |
| Urgent | AMBER tier, same-day review | amber `#B45309` on `#FFFBEB` |
| Safe | GREEN tier, supportive home care | green `#047857` on `#ECFDF5` |

Never rely on colour alone: every tier also has a text label and an icon.

## 2. Typography

| Use | Font |
|---|---|
| Display headlines | Fraunces (self-hosted), used sparingly |
| Body and controls | Plus Jakarta Sans (self-hosted), 14 to 16 px baseline |
| Readings and timers | IBM Plex Mono (self-hosted) with tabular numerals |
| Urdu | Noto Nastaliq Urdu or the device Nastaliq font, generous line height, RTL containers |

Minimum text size is 11 px for secondary labels; body copy stays at 14 px or larger.

## 3. Layout and safe areas

- Mobile first. The bottom navigation holds at most five primary destinations.
- **Safe areas:** the header, bottom navigation and every full-screen dialog pad themselves with `--sat`, `--sab`, `--sal`, `--sar` so nothing is hidden behind the camera cut-out or the system navigation bar. These variables combine the standard `env(safe-area-inset-*)` with Capacitor's injected `--safe-area-inset-*`.
- Use `min-h-dvh` rather than `min-h-screen` so mobile browser chrome does not clip content.
- Android back steps through visited tabs (history entries) and exits only from the first Home screen.

## 4. Touch and accessibility

- Buttons have a minimum 40 px height on touch screens (48 px for primary navigation); opt out with `data-compact` only for deliberately small controls.
- Visible focus ring (`:focus-visible`) on every interactive element.
- Icon-only controls need an `aria-label`; the current page in navigation carries `aria-current="page"`.
- Respect `prefers-reduced-motion` in CSS and in the pacers.
- Urdu screens use `dir="rtl"` on the container.

## 5. Illustration

Faceless matte-clay SVG shapes (sun over pebble, moon over pebble, stacked stones, flame, open book, seated grounding figure). Figures never have eyes or mouths. No emojis in UI chrome.

## 6. Motion

1. 50 ms stagger on stacked lists.
2. 200 ms ease for dropdowns and accordions.
3. Modals scale 0.95 to 1.00 over 200 ms.
4. Buttons press to `scale(0.97)`.
5. Exits (140 ms) are faster than entrances (220 ms).
6. Animate `transform` and `opacity` only.
7. Honour reduced-motion.
8. No decorative looping animation; pacers animate only after the user starts them.
