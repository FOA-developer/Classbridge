# ClassBridge — design system

## Product
ClassBridge is a multilingual learning platform for African primary and secondary school children. It has four views: the **child** learner area (playful, panda study buddy), the **parent** dashboard, **teacher** publishing, and **admin** (founder). Users are often on low-end Android phones, sometimes outdoors. Interface languages include Yorùbá and Igbo, which use accented letters (ẹ ọ ṣ ị).

## Direction
- **Inspiration** (`inspo/`): a dark, playful language-learning app. We take its *patterns*, not its look:
  - chunky 3D "press" buttons with a solid bottom edge and small-caps labels
  - a left sidebar with a clearly outlined active item, and a right column of side cards
  - coloured unit banners with a small label above the title
  - a winding path of round lesson buttons
  - the mascot standing on a soft ground shadow
  - dialogs with the mascot as the hero
- **Two moods, one system.** The child area is playful (path, 3D buttons, panda). Parent, teacher and admin are calmer and more premium (soft cards, whitespace, clean tables). Both use the same colour tokens, spacing and type.
- **Priority when sources disagree:** brand colours > inspiration > high-end visual guidance > component defaults.

## Colour tokens (`app/globals.css`, the only place colours are defined)
| Token (Tailwind) | Light | Dark | Use |
|---|---|---|---|
| `maroon` / `maroon-dark` | #7a1f2b / #5c1620 | same / #4a121a | Primary fills / 3D edge |
| `maroon-ink`, `maroon-soft` | #7a1f2b, #f7e8ea | #ee9aa4, #3a1a1f | Maroon text / tint backgrounds |
| `green` (+ `-ink`, `-soft`) | #2e7d32 | ink #86cc89 | Success, progress, secondary CTA |
| `gold` (+ `-ink`, `-soft`, `on-gold`) | #c9a227 | ink #e4c662 | Highlights, premium. **Text on gold is always `on-gold` (ink)** |
| `brown` (+ `-ink`, `-soft`) | #6b4226 | ink #dfb994 | Teacher content, warmth |
| `paper` / `card` / `raised` | #ffffff / #ffffff / #f7f2ed | #15110f / #1e1916 / #28211d | Page / card / inset surfaces |
| `ink` / `muted` / `line` / `line-strong` | #1b1b1b / #5b5551 / #e7dfd8 / #d6cbc1 | #f5efe9 / #b5aaa2 / #362d27 / #4a3f37 | Text, borders |

Contrast: white on maroon 10.2:1, on brown 8.6:1, on green 5.1:1; ink on gold 7.1:1. White on gold fails (2.4:1). In dark mode brand-coloured text uses the `-ink` tints.

**Theme:** always light, with a **white page** (`paper` = #ffffff). A dark token set exists but is opt-in only (`data-theme="dark"` on `<html>`) and is not used.

## Type
Nunito (rounded, supports Yorùbá/Igbo accented letters). Sizes: 12 / 14 / 16 / 20 / 28 / 40 / 56. Weights 600 body, 800 labels, 900 headings. Buttons and the `eyebrow` label use small caps with letter spacing 0.06–0.14em.

## Components (Tailwind `@utility`)
- `btn-primary`, `btn-green`, `btn-gold`, `btn-brown`, `btn-ghost`, `btn-text`: 3D press buttons, minimum height 48px (`btn-text` 44px).
- `card`: radius 24, hairline border, soft warm shadow. `card-link` adds hover lift and press.
- `shell` + `shell-core`: double-bezel featured panel.
- `input`, `label`, `chip`, `eyebrow`.
- App frame: `components/shell/AppShell.tsx` (sidebar, mobile bottom tabs). Public pages use `SiteHeader` (floating bar).
- Icons: Phosphor. Use `duotone`/`fill` for navigation and the child area, `regular`/`bold` for actions. Interface chrome never uses emoji; subject emoji from the database are allowed as content.

## Motion
- Easing: `--ease-out` cubic-bezier(0.23,1,0.32,1); `--ease-spring` cubic-bezier(0.32,0.72,0,1).
- Button press: 120ms, translates onto its 4px edge. Hover: 150–220ms, and only on devices with a mouse.
- Entrances: `animate-rise` (420ms), `animate-pop` (320ms), `stagger` lists (40ms steps).
- `prefers-reduced-motion` turns all animation off.

## Decisions log
- 2026-12-04: Theme follows the device, with light and dark both fully designed. Why: dark mode saves battery on low-end OLED phones; light mode for daylight. (User OK.)
- 2026-12-04: Phosphor icons replace emoji in interface chrome. Why: consistency, and emoji read as AI-made. (User OK.)
- 2026-12-04: Kept Nunito. Why: rounded and friendly, with full Yorùbá/Igbo accent support.
- 2026-12-04: Dark surfaces are warm (taken from the brown) rather than the cold grey of the inspiration, so the dark theme stays on-brand.
- 2026-12-04: `themeColor` in `app/layout.tsx` repeats the page hex values because browser meta tags can't read CSS variables. Keep them in sync.

- 2026-12-04: The 3D press pattern is shared. Set `--edge` (and `--depth`) inline and add `data-press`; interactive tiles sink onto their edge when pressed (`globals.css`). Why: inline box-shadows couldn't react to `:active`.
- 2026-12-04: Reduced motion keeps opacity fades and removes movement. Why: fades help comprehension (emil-design-eng).
- 2026-12-04: Eyebrow labels appear only where they carry information (lesson step, admin section, plan). Feature tiles use an inline coloured icon instead of a tinted square. Why: these are generated-look tells (unslopovich).
- 2026-12-04: Added a skip link, scroll padding for the sticky header and bottom tabs, ellipsis placeholders, a confirmation step for deleting a curriculum, and branded error and not-found pages. Why: web-design-guidelines audit.

- 2026-12-04: **Light only, white background** (reverses the earlier follow-the-device decision). Why: it is a children's product and should feel bright and light. (User request.)
- 2026-12-04: The landing page leads with **access to education** (the main aim): the hero says so, and a maroon section lists the barriers ClassBridge removes (cost, language, data, devices, curriculum). Every claim must stay true to the product. (User request.)

- 2026-12-04: Panda art is a **real giant panda** (black ears, eye patches, legs and shoulder band; white face and body; holds bamboo) with **3D clay shading**: radial-gradient fur lit from the top-left, soft cast and ground shadows, glossy highlights (`components/panda/shading.tsx`, shared by HeroPanda, PandaLoader and PandaFace). Why: the user wanted a realistic panda that feels 3D, without a heavy 3D engine on low-end phones.
- 2026-12-04: Loading states use the panda (sitting and eating bamboo, jumping and flipping). Pages use `loading.tsx`; slow server actions show `ActionPendingOverlay` after 500ms.

## Open questions
- The logo is still a placeholder until the graphics designer delivers the final mark.
- New learner interface strings (navigation labels, "Your progress" and similar) are English-only in ha/yo/ig/ss and need native-speaker translations.
- Performance hasn't been profiled on a real low-end device yet.
