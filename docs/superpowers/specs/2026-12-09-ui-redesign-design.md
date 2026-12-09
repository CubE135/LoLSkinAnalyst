# UI redesign ("Direction A · Grid") — design

Date: 2026-12-09 · Branch: `redesign`

## Intent

The app works, but its look is dated: three big blue circles, a pill-button
filter block, solid role-coloured tiles with tiny icon buttons, and a Bootstrap
pop-up for skins. The owner wants a modern look and chose **Direction A · Grid**
from three clickable prototypes (canvas: https://claude.ai/artifact/XbzKyNDhbvW7pntpGhYTKK,
artboard "A · Grid"). This document turns that prototype into a buildable plan
for the real app.

The prototype is the visual reference for layout, spacing, colours and type.
Where it used sample data or placeholders, this document says what the real app
shows instead.

## Goals

- Re-skin and re-lay-out the renderer to match prototype A.
- Keep every feature the app has today: the three stats, all seven filters,
  search, per-champion owned / not-owned / shard skin views with prices and
  sale discounts, minimize/close, the "Did you start League?" error screen.
- Add what prototype A introduced: role tabs, per-champion "x / y skins"
  progress, shard / sale / not-owned badges on cards, a slide-in skins panel
  with tabs and counts.
- Remove Bootstrap, Font Awesome and the hand-compiled SCSS/CSS pair.

## Non-goals

- No change to how data is fetched from the League client (LCU) or DDragon,
  apart from the optional memoisation noted under Builder's calls.
- No window size change: the window stays 850×650, frameless, not resizable.
- No new data views (sorting, tables, collection pages) — those were
  directions B and C, not chosen.
- No fix of the security issues in `src/main.ts` (`doExec`, disabled TLS
  checks); tracked separately.

## Anti-goals

- Losing a filter or changing what an existing filter matches.
- Shipping a UI that needs the network for fonts or icons (fonts and icons are
  bundled; only champion/skin images come from DDragon as today).
- A big-bang rewrite of the data model. `Champion`, `ChampionList`,
  `CountUtility`, `LootList`, `Skin`, `SkinShard`, `ApiClient`, `CmdClient`
  keep their logic.

## Constraints

- Electron 45 renderer (Chromium), Vite 8, TypeScript 6, jQuery 4, Shuffle.js.
- Window 850×650 fixed; custom title bar is the drag region.
- Builds and runs on Windows (the League client is Windows-only).
  `node_modules` must be installed from Windows (see repo memory / README).
- No test suite exists. Verification is `bun run typecheck`, `bun run lint`
  (no new errors beyond the existing 40), `bun run package` on Windows, and a
  manual click-through with League running.

## Approaches considered

1. **Restyle on top of Bootstrap + Font Awesome.** Least code moved, but most
   new CSS would be overrides of Bootstrap defaults; the panel would be a
   restyled Bootstrap offcanvas.
2. **Drop Bootstrap and Font Awesome, own CSS, keep jQuery/Shuffle.** *(chosen
   by the owner)* The new layout is simple flex/grid; the panel is ~60 lines of
   our own code; ~12 icons become inline SVG. The TS modules keep their shape;
   mostly the HTML they emit changes.
3. **Rewrite the renderer in a framework (Svelte/Preact).** Same result, far
   more risk and churn. Rejected.

## The design

### Layout (top to bottom, inside 850×650)

1. **Title bar** (36 px, drag region): app mark + "SkinAnalyst" on the left;
   minimize and close buttons (inline SVG, `aria-label`s) on the right.
2. **Stats row**: three cards in a 3-column grid.
   - *Skins owned*: `skinsOwnedCount` / (`skinsOwnedCount + skinsNotOwnedCount`),
     progress bar in accent colour, sub-line "N still to collect · P%".
   - *Skin shards*: `skinShardCount`, sub-line "N legendary"
     (`skinShardLegendaryCount`); bar shows legendary share.
   - *Champions owned*: `championOwnedCount` / total, bar, sub-line
     "Complete roster" when all owned, else "N not owned".
3. **Toolbar**, two rows:
   - Search input (always visible, ~220 px, with icon) + role segmented
     control: All, Assassin, Fighter, Mage, Marksman, Support, Tank.
   - Seven toggle chips (AND-combined, as today), same semantics as today's
     filters, clearer labels:
     | Today | New label | Matches (unchanged) |
     |---|---|---|
     | Champ Owned | Champ owned | `champion.owned` |
     | Champ not Owned | Champ not owned | `!champion.owned` |
     | Skins Owned | Has skins | at least one owned skin |
     | Skins not Owned | No skins | no owned skin |
     | Shards Owned | Has shards | `skinShards.length > 0` |
     | Skins on Sale | On sale | any store item with `sale !== null` |
     | Eternals not Owned | Eternals missing | Series 1 stones owned < available |
     (Prototype A showed "Skins missing"; that was a sample label. The real app
     keeps today's "no owned skin" meaning, labelled "No skins".)
4. **Section header**: "Champions" + visible count (updated on every filter,
   role or search change); right-aligned hint "Click a champion for skins".
5. **Champion grid**: 6 columns, scrolls inside the remaining height. Each card
   is a `<button>`:
   - Real champion icon (DDragon image already fetched today), round, 46 px,
     with a 1 px ring in the role colour.
   - Name; "x / y skins" (owned / `champion.skins.length`, base skin excluded
     as today); 4 px progress bar in role colour.
   - Badges row: "N shard(s)" if shards; "Sale" if the sale filter would match;
     "Not owned" if the champion is not owned.
   - Clicking opens the skins panel for that champion.
6. **Skins panel** (replaces the Bootstrap modal): slides in from the right,
   400 px wide, below the title bar, over a dimmed scrim. Closes on the close
   button, a scrim click, or Escape.
   - Header: icon, name, "Role · x of y skins owned".
   - Tabs with counts: Owned, Not owned, Shards.
   - 2-column tile grid: DDragon splash image (as today, `object-fit: cover`,
     ~92 px tall), skin name, price from today's `calcSkinPrice` shown as text
     with the currency as a suffix ("1350 RP", "810 OE", "6300 BE"; "n/a" when
     unknown), discount badge ("−40 %") when on sale. Owned tab shows "Owned"
     instead of a price. The wiki-hosted currency icons are dropped (see
     Builder's calls).
   - Empty tab: "Nothing here yet."
7. **Loading state**: stats show a muted placeholder, grid shows a centred
   spinner (CSS, no icon font) until data is rendered.
8. **Error screen** (replaces the overlay): full-window, same dark style, a
   large inline-SVG icon, "Couldn't reach the League client", "Is League of
   Legends running?", primary button "Retry" (reloads, as today).

### Visual tokens (from prototype A)

- Background `#0e1016`; surface `#151821`; border `#1f2330`; raised border
  `#262b3a`; text `#e7e9ef`; muted text `#9aa1b2` / `#8b92a5`.
- Accent `#7c8cff` (chips "on", skins bar, focus rings).
- Role colours: Assassin `#e05d7a`, Fighter `#e0a148`, Mage `#5b9cf0`,
  Marksman `#6cc08a`, Support `#4fc1d6`, Tank `#9b86f0`. LCU roles arrive
  lowercase (`champion.role` = `roles[0]`); map case-insensitively.
- Badges: shard `#2a2317`/`#f0bd6e`, sale `#2c1820`/`#ff8fa6`,
  not-owned `#232735`/`#b4bacb`.
- Type: Inter (UI), Space Grotesk (numbers, headings). Radii: cards 10–12 px,
  chips 14 px, inputs 8 px. Thin 6 px scrollbars.

### Code shape

- `index.html`: new static skeleton (title bar, stats, toolbar, grid container,
  panel, error screen). Bootstrap classes and Font Awesome `<i>` tags removed.
- `src/assets/css/app.css` (new, plain CSS with custom properties and native
  nesting) replaces `main.scss`, `main.min.css`, `css/ext/*`, `js/ext/*`,
  `css/webfonts/*` and `fonts/Exo2-Regular.ttf`, which are deleted.
- `src/renderer.ts`: imports `app.css` and the font packages instead of the
  vendored CSS and tippy CSS.
- `Champion`: additionally stores the full `roles` array (`role` stays
  `roles[0]` and drives the card colour). `render()` emits the new card
  markup; `data-groups` gains one `role_<role>` group per role so Shuffle can
  filter by role.
- `FilterUtility`: `filter()` also takes the active role; updates the count
  element. Group logic unchanged apart from the role group.
- `DOMUtility`: `renderCounts()` fills the new stat cards; `handleFilters()`
  wires chips, role tabs and search (input event, no show/hide animation);
  the Bootstrap modal code becomes a small panel controller
  (`openPanel(champion, tab)`, `closePanel()`, tab switching, Escape).
  `renderConnectionError()` shows the new error screen.
- Icons: a small `icons.ts` exporting inline SVG strings (minimize, close,
  search, alert, app mark).
- `global.d.ts`: drop `BootstrapModalType`; keep `FiltersType` keys
  (ids may stay `filter_*`).
- `package.json`: remove `bootstrap`, `@types/bootstrap`, `tippy.js`; add
  `@fontsource-variable/inter` and `@fontsource/space-grotesk` (bundled fonts).

## Builder's calls (decided here, may be revisited)

- **Role tabs match any of a champion's roles**, not only the primary one, the
  way the League client's own role filter works (a mage/support shows under
  both Mage and Support). Card colour uses the primary role.
- **Currency as text, no icons**: prices read "1350 RP" etc., as in prototype
  A. The three `wiki.leagueoflegends.com` icons are no longer loaded, so
  `calcSkinPrice` drops its `icon` field. Keeps the "no network for UI chrome"
  anti-goal and avoids bundling Riot images.
- **tippy.js removed**: every card shows its name, and panel tiles show skin
  names, so tooltips are no longer needed. Long skin names wrap to two lines.
- **Fonts bundled via Fontsource**, not Google Fonts, so the UI never depends
  on the network for type.
- **Plain CSS, no Sass**: Chromium in Electron 45 supports nesting.
- **DDragon memoisation (optional, small)**: `getLatestDDragonVersion()` and
  `getChampionMapping()` may be cached in module scope, because opening the
  panel calls them once per skin today. Behaviour is unchanged otherwise.
- **Card hover/focus**: subtle surface lift and a visible accent focus ring for
  keyboard users.

## Left to the builder

- Exact markup and class names, CSS file organisation within `app.css`.
- Panel open/close animation (a short slide/fade is fine; keep it under
  200 ms).
- How the spinner and placeholders look, within the tokens above.
- Commit granularity on the `redesign` branch.
