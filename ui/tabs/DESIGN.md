# Tab design system

Every tab is one product: same spacing, type, colours, states and words. Everything here lives in `shared.js`
(edit it there, then `python3 ui/tabs/sync-shared.py`). A tab adds local CSS only for what is truly its own,
and builds that from the tokens below, never from raw pixel or colour values.

## Tokens (CSS custom properties on `.paas`)

| Kind | Tokens |
|---|---|
| Space (4 px grid) | `--s1` 4 · `--s2` 8 · `--s3` 12 · `--s4` 16 · `--s5` 20 · `--s6` 24 · `--s8` 32 · `--s10` 40 · `--s12` 48 |
| Radius | `--r-sm` 6 (code, tags) · `--r-md` 8 · `--r` 10 (buttons, inputs) · `--r-lg` 12 (cards) · `--r-full` (pills) |
| Type | `--fs-xs` 12 (labels, meta) · `--fs-sm` 13 (secondary) · `--fs-md` 14 (body) · `--fs-lg` 16 · `--fs-xl` 18 (tab title) · `--fs-2xl` 24 · `--fs-3xl` 28 (tile numbers); `--font`, `--mono` |
| Status colour | `--c-ok` `--c-warn` `--c-bad` `--c-info` `--c-off` (text, 4.5:1 in both themes) and `--t-ok` … `--t-off` (12 % tints for backgrounds) |
| Theme | the host's `hsl(var(--background/--foreground/--card/--muted/--muted-foreground/--border/--input/--primary/--accent/--destructive/--ring))` |
| Depth | `--e1` (cards, tiles, lists), `--e2` (hovered clickable card, popover), `--e3` (dialog, toast): ink-tinted shadows in light, a top-edge hairline highlight in dark; `--shadow-sm` = `--e1`, `--shadow-md` = `--e2` |
| Derived | `--tonal` / `--tonal-h` / `--tonal-fg` (accent tint fill and its text), `--tx2` (secondary text), `--border-strong` (hovered clickable card, table header rule), `--well` (input fill: card in light, sunken below the card in dark), `--spectrum` (the gradient) |
| Other | `--measure` (72ch reading width), `--ease` |

Rules: primary (violet gradient) is for the one main action of a view; "Add", "Connect", "Download", "Try again" and other
repeated actions are `.tonal`. The gradient appears only on that button, the 2 px spectrum hairline (active sub-tab, top edge of
dialogs) and meters. Status colours only for status; never colour alone (pills keep a shape: ok ●, warn ■, bad ▲, off ○).
Sentence case everywhere, including labels and table headers (12/600, no ALL-CAPS). No coloured left bars.

## Layout

- Root: `<div class="paas">` + `<style>${PAAS_CSS}</style>`. Max width 1120, padding 16/32 (16 on phones).
- Top: `header(title, subtitle, actionsHtml)`; at most one primary button in it.
- Sub-sections: `.subtabs` with `role=tablist` / `role=tab` / `aria-selected` (arrow keys move). Small view switches: `.seg`.
- Filter row: `.toolbar` with `searchBox(label)`, `.seg` or `.chip[aria-pressed]` filters, then actions.
- Groups of things: `.cards` grid of `.card` (with `.foot` for actions), or `.list` of `.li` rows (`.main` + `.actions`).
- Facts: `.tiles.strip` (one divided strip; plain `.tiles` only for separate boxes) / `.tile` (`.k` label, `.v` value, `.sub`), `.kv` (dl), `table` in `.table-wrap`
  (add `class="rwd"` and `data-label` on each `td` so it turns into stacked rows under 640 px).
- Section labels: `.sec-label`. Card header: `.card-head` (title + sub left, actions right).
- Helpers: `.stack` (.tight/.loose), `.row`, `.spread`, `.grow`, `.muted`, `.small`, `.mono`, `.truncate`, `.clamp2`, `.divider`, `.count`.

## Components

| Need | Use |
|---|---|
| Buttons | `.btn` (primary: one per view), `.btn.tonal` (Add, Retry, per-item actions), `.btn.ghost` (secondary), `.btn.link`, `.btn.danger` (`.solid` to confirm), `.sm`; `.icon-btn` + `aria-label` for icon-only |
| Inputs | `.field` > `label` (+ `.opt` "optional" / `.req`) + input + `.hint` / `.error`; `.fields` grid; `.form-actions` |
| Status | `.pill.ok/.warn/.bad/.info/.off`; `.tag` for quiet labels; `.count` for numbers in tabs |
| Notes | `callout(kind, html)`: info / ok / warn / bad |
| On/off | `switchEl(on, label)` (role=switch) |
| Loading | `skeleton('cards'|'table'|'list')` shaped like the content, never a bare "Loading..." |
| Empty | `emptyBlock(text, actionLabel, fn, {icon, title})`: left-aligned, 40 px icon tile, title says what is missing, text says how to get it, one tonal button |
| Error | `errorBlock(message, retry)` with Try again |
| Busy button | `busy(btn, 'Saving...')` |
| Confirm | `confirmInline(btn, {title, text, confirmLabel, danger})`, never `confirm()` |
| Feedback | `statusLine(container)` for inline status, `toast(text, kind)` for a short note after an action (status glyph, 4 s, waits while hovered, bottom centre on phones) |
| Dialog | `modal({title, body, actions})` for a form that would crowd the page |

## Words

Sentence case everywhere ("Add person", not "Add Person"). Buttons are verbs. Say what happened and what to do next,
in plain words; no internal names, paths only where the person needs them. Times with `fmtTime`, sizes with `fmtSize`.

## Accessibility

Visible focus ring (`:focus-visible`) on everything; 44 px targets on touch; `aria-live` status lines; labels on every
input; icon-only buttons have `aria-label`; reduced motion is respected; contrast 4.5:1 for text in both themes.
