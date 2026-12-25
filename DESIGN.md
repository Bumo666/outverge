# Outverge design system

The tokens live in `:root` in `app/globals.css`. This file records what they are for and which exceptions are deliberate. When the two disagree, fix one of them in the same change.

## Foundations

- **Primary system:** Apple Human Interface Guidelines, Layout. Clear hierarchy, aligned edges, progressive disclosure, respect for safe areas.
- **Breakpoint classes:** borrowed from Material 3. Compact is below 600px, medium is 600-839px, expanded is 840px and up.
- **Layout:** one centred reading column, at most 800px wide (`--page`). Running text is capped at `--measure`: 65ch, or 36em in Chinese.

## Spacing

| Token | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|
| `--space-*` | 4px | 8px | 12px | 16px | 24px | 32px | 48px | 64px |

- `--gutter` is 16px on compact screens and 24px from 600px.
- Use a token for every gap, margin and padding. Small optical values inside badges, check marks and chart marks (1-2px, 6px) are the only literals, along with `em` spacing that follows running text.

## Typography

| Token | Size | Use |
|---|---|---|
| `--text-xs` | 0.75rem | Badges, captions, legends, bottom navigation |
| `--text-sm` | 0.875rem | Secondary UI text, segmented controls |
| `--text-ui` | 0.9375rem | Buttons, form controls, status messages |
| `--text-body` | 1.0625rem | Body text |
| `--text-read` | 1.125rem | The letter |
| `--text-h3` | 1.25rem | Third-level headings, wordmark |
| `--text-h2` | 1.5rem | Section headings |
| `--text-h1` | 1.625rem to 2.5rem, fluid | Page headings |

- **Serif is for reading:** `--font-display` (headings) and `--font-read` (text). `--font-brand` keeps the wordmark in one Latin serif stack in both languages.
- **Sans is for operating:** `--font-ui` (controls, labels, metadata, diagram text).
- **Latin stacks:** display starts with Lora, then Source Serif 4; reading starts with Source Serif 4; both fall back through Iowan Old Style, Palatino and Georgia. UI starts with Inter, then the system sans.
- **CJK stacks, under `html[lang="zh"]`:** display and reading use Noto Serif SC, Source Han Serif SC, Noto Serif CJK SC, Songti SC, STSong, SimSun. UI uses Noto Sans SC, PingFang SC, Microsoft YaHei, then the system sans. Chinese also gets taller line heights, bolder headings and no negative tracking.
- No web fonts are loaded. Each stack uses the first installed face.
- The large-text setting raises the root font size to 118%, so text sizes must be in `rem`.

## Colour

The palette is based on Flexoki.

| Role | Token | Default | Warm paper |
|---|---|---|---|
| Page | `--paper` | `#fcfbf8` | `#fffcf0` |
| Quiet surface | `--surface` | `#f4f3ee` | `#f2f0e5` |
| Raised surface | `--raised` | `#fffefc` | same |
| Text | `--ink` | `#100f0f` | same |
| Accent | `--accent` | `#205ea6` | `#1a4f8c` |
| Danger | `--danger` | `#af3029` | same |
| Success | `--success` | `#536907` | same |
| Warning | `--warning` | `#664d01` | same |

- The high-contrast setting overrides these with white surfaces, black text and borders, and a darker accent (`#163b66`). It wins over warm paper.
- `--fx-*` colours are for diagrams only.

## Actions

- `.primary`: filled accent, for the main action in a group.
- `.secondary`: outlined, neutral. `.ghost`: text only.
- `.danger`: outlined in `--danger`, for actions that delete data. It is never filled, so a safer action beside it, such as export, stays more prominent.

## Radius

| Token | Value | Use |
|---|---|---|
| `--radius-sm` | 6px | Badges |
| `--radius` | 8px | Buttons, inputs, panels |
| `--radius-lg` | 12px | Cards, dialogs |
| `--radius-pill` | 999px | Station chips |

**Exception:** `--radius-sm` is off the 4px grid on purpose. It follows the 6px step found in Fluent 2 and Atlassian radius conventions, and keeps small badges from looking either square or pill-shaped.

## Touch targets

- The minimum target is 44 x 44px (`--touch`). Every `button` inherits it. Segmented controls may shrink in width to fit, never in height.
- The minimum also applies to SVG diagram interactions, measured in rendered CSS pixels, not viewBox units.
- **Metro map selection:** the 44 x 44px `.metro-chip` buttons below the map are the primary accessible station controls. The map SVG keeps `role="img"` with no nested buttons or sub-44px hit circles, and resolves pointer taps to the nearest station within a bounded radius as a convenience.

## Safe areas

The viewport uses `viewport-fit=cover`, so the page pads all four sides itself. Use the tokens below, not `env()` directly. With no insets they add nothing.

| Token | Meaning |
|---|---|
| `--safe-top`, `--safe-right`, `--safe-bottom`, `--safe-left` | Raw insets |
| `--gutter-left`, `--gutter-right` | The larger of the gutter and the side inset |
| `--top-bar` | 56px header plus the top inset |
| `--bottom-bar` | 64px bottom bar plus the bottom inset; from 900px, the inset alone |

- Bar backgrounds run to the screen edge; their contents stay inside the insets.
- The drawer pads its top, right and bottom. It grows by the right inset where there is room, so its content keeps its width.
- Dialog padding, the floating banner and the skip link clear the insets too.

## Breakpoints in use

| Width | Change | Status |
|---|---|---|
| 599px / 600px | Full-width main actions below; wider gutter and card padding, centred dialogs and smaller diagram units above | Material 3 compact/medium |
| 900px | Bottom navigation becomes top navigation | Intentional, see below |
| 479px and below | The menu button hides its visible label but keeps its accessible name | Intentional layout refinement |
| 420px and below | The two chart metrics stack in one column | Intentional layout refinement |
| 359px and below | Larger label units on the main diagrams | Compact screen readability |

**Why 900px and not 840px:** the top navigation needs room for the wordmark plus four links beside the header actions, so it switches later than the expanded class begins.

## Diagram labels

SVG text is sized in viewBox units, so its size on screen also depends on how large the diagram is drawn. The label tokens are in `rem`, so they follow the root font size and the large-text setting.

| Token | Below 600px | From 600px, main diagrams | Use |
|---|---|---|---|
| `--diagram-label` | 0.6875rem (11 units) | 0.5625rem (9 units) | All standard labels |
| `--diagram-label-strong` | 0.75rem (12 units) | 0.6875rem (11 units) | Ticket fare, triangle question mark |
| `--diagram-numeral` | 1.125rem (18 units) | same | Ticket stub number |

- **Phones:** the main diagrams are 320 units wide and draw at about 1:1 on a 390px-wide screen, so standard labels render at about 11px.
- **From 600px:** the main diagrams reach their 480px cap and draw at 1.5x, so 9 units render at about 13.5px. The confounder triangle is capped at 320px, so it keeps the phone sizes at every width.
- **Up to 359px:** `.flagship-svg` raises standard labels to 0.75rem and strong labels to 0.8125rem. At 320px with a 252px drawing width, standard labels render at about 9.45px. The triangle keeps the base tokens. The ticket title and inspection line use 88% and 92% of the standard size at every width.
- Never set a diagram font size in `px`. If a label does not fit, move it or change the geometry before making it smaller.
