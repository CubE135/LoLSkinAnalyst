# UI Redesign (Direction A · Grid) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the dated Bootstrap UI with the approved "Direction A · Grid" design while keeping every existing feature.

**Architecture:** Pure, DOM-free helpers (filter groups, stats, prices, skin partitioning, DDragon cache) get unit tests with Vitest. The jQuery classes (`Champion`, `FilterUtility`, `DOMUtility`) keep their roles but emit the new markup and call those helpers. One plain CSS file with custom properties replaces Bootstrap, Font Awesome and the SCSS pair; a self-written slide-in panel replaces the Bootstrap modal.

**Tech Stack:** Electron 45, Vite 8, TypeScript 6, jQuery 4, Shuffle.js 6, Vitest (new), Fontsource (Inter, Space Grotesk), Bun.

**Spec:** `docs/superpowers/specs/2026-12-09-ui-redesign-design.md` (visual reference: artboard "A · Grid" at https://claude.ai/artifact/XbzKyNDhbvW7pntpGhYTKK)

## Global Constraints

- Work on branch `redesign`. Commit subjects start with a gitmoji; no AI attribution lines.
- Install packages **from Windows only**: `powershell.exe -NoProfile -Command 'Set-Location D:\Dateien\Development\ElectronJS\lolskinanalyst; bun add -d <pkg>'`. Never run `bun install`/`bun add` from WSL (it replaces Windows native binaries). Run builds (`bun run package`) from Windows the same way. `bun run typecheck`, `bun run lint`, `bun run test` may run from either side.
- Window stays 850×650, frameless, not resizable: do not touch `src/main.ts`.
- Lint baseline: `bunx eslint .` reports 40 problems today. No task may raise that number.
- No network for fonts or icons. Only champion icons and skin splashes load from DDragon, as today.
- Data model logic in `ApiClient`, `CmdClient`, `ChampionList`, `CountUtility`, `LootList`, `Skin`, `SkinShard` stays unchanged, except `Champion` gains `roles`.
- Tokens (verbatim): background `#0e1016`; surface `#151821`; border `#1f2330`; raised border `#262b3a`; text `#e7e9ef`; muted `#9aa1b2` / `#8b92a5`; accent `#7c8cff`; roles Assassin `#e05d7a`, Fighter `#e0a148`, Mage `#5b9cf0`, Marksman `#6cc08a`, Support `#4fc1d6`, Tank `#9b86f0`; badges shard `#2a2317`/`#f0bd6e`, sale `#2c1820`/`#ff8fa6`, not-owned `#232735`/`#b4bacb`. Fonts Inter (UI) and Space Grotesk (numbers, headings).
- Copy (verbatim): chips "Champ owned", "Champ not owned", "Has skins", "No skins", "Has shards", "On sale", "Eternals missing"; roles "All", "Assassin", "Fighter", "Mage", "Marksman", "Support", "Tank"; stat labels "Skins owned", "Skin shards", "Champions owned"; header "Champions" + hint "Click a champion for skins"; empty grid "No champions match these filters."; panel tabs "Owned", "Not owned", "Shards"; empty tab "Nothing here yet."; error screen "Couldn't reach the League client" / "Is League of Legends running?" / button "Retry".

## Review Focus

1. A champion with no non-base skins (total 0) shows "0 / 0 skins" and an empty bar, never `NaN%`. Pinned by `progressPct` tests in Task 2.
2. A champion with no Eternals data, or without a "Series 1" set, must not crash group building (today's code throws on a missing set). Pinned in Task 1.
3. A skin with no store entry or no price shows "n/a"; Blue Essence prices (`IP` in the LCU) read "BE". Pinned in Task 2.
4. Search ignores case and surrounding spaces and matches names with punctuation ("Kai'Sa", "Nunu & Willump"). Pinned in Task 1.
5. Opening another champion or switching tabs while splash URLs are still resolving must never show the previous champion's tiles. Guarded by a render token in Task 4, checked manually in Task 5.

---

### Task 1: Test setup and filter groups with roles

**Files:**
- Modify: `package.json` (add `vitest` dev dependency, script `"test": "vitest run"`)
- Modify: `src/types/global.d.ts` (add `RoleKey`, `FilterState`)
- Modify: `src/assets/ts/classes/models/Champion.ts` (add `roles: string[]`)
- Create: `src/assets/ts/classes/utilities/filterGroups.ts`
- Modify: `src/assets/ts/classes/utilities/FilterUtility.ts` (`getGroups` delegates)
- Test: `tests/filterGroups.test.ts`

**Interfaces:**
- Produces (global types):
  - `type RoleKey = 'all' | 'assassin' | 'fighter' | 'mage' | 'marksman' | 'support' | 'tank'`
  - `type FilterState = { filters: FilterKeyType[]; role: RoleKey; query: string }`
- Produces (`filterGroups.ts`):
  - `type GroupSource = Pick<Champion, 'owned' | 'skins' | 'skinShards' | 'storeItems' | 'statStone' | 'roles'>` (type-only import of `Champion`)
  - `getGroups(c: GroupSource): string[]`: today's `filter_*` keys (same rules as `FilterUtility.getGroups`) plus `role_<role lower-cased>` for every entry in `c.roles`. A missing `statStone` or a missing "Series 1" set adds no eternals group and does not throw.
  - `matchesChampion(groups: string[], name: string, state: FilterState): boolean`: every `state.filters` key in `groups`; `state.role === 'all'` or `groups` has `role_${state.role}`; `state.query.trim().toLowerCase()` empty or a substring of `name.toLowerCase()`.
- Produces (`Champion`): `roles: string[]` (= `championData.roles`); `role` stays `roles[0]`.

- [ ] **Step 1: Install Vitest from Windows and add the script**

Run: `powershell.exe -NoProfile -Command 'Set-Location D:\Dateien\Development\ElectronJS\lolskinanalyst; bun add -d vitest'`, then add `"test": "vitest run"` to `scripts`.
Expected: `vitest` in `devDependencies`; `git diff bun.lock` only adds Vitest and its dependencies.

- [ ] **Step 2: Write the failing tests in `tests/filterGroups.test.ts`**

Fixtures are plain objects cast to the types (`{ owned: true } as Skin`, `{ sale: null } as StoreCatalogType`, `{ sets: [{ name: 'Series 1', stonesOwned: 1, stonesAvailable: 3 }] } as StatStoneType`).

```ts
test('getGroups: owned champ with skins, shards, sale, missing eternals, two roles', () => {
  const g = getGroups({ owned: true, skins: [{ owned: true } as Skin, { owned: false } as Skin],
    skinShards: [{} as SkinShard], storeItems: [{ sale: {} } as StoreCatalogType],
    statStone: series1(1, 3), roles: ['mage', 'Support'] })
  expect(g).toEqual(expect.arrayContaining(['filter_owned', 'filter_skins_owned', 'filter_shards',
    'filter_sale', 'filter_eternals_unowned', 'role_mage', 'role_support']))
  expect(g).not.toContain('filter_unowned')
  expect(g).not.toContain('filter_skins_unowned')
})
test('getGroups: unowned champ without skins, shards, sale or eternals data', () => {
  const g = getGroups({ owned: false, skins: [{ owned: false } as Skin], skinShards: [],
    storeItems: [{ sale: null } as StoreCatalogType], statStone: undefined, roles: ['tank'] })
  expect(g.sort()).toEqual(['filter_skins_unowned', 'filter_unowned', 'role_tank'])
})
test('getGroups: statStone without a Series 1 set does not throw', () => {
  const stone = { sets: [{ name: 'Series 2', stonesOwned: 0, stonesAvailable: 3 }] } as StatStoneType
  expect(getGroups({ ...base, statStone: stone })).not.toContain('filter_eternals_unowned')
})
test('getGroups: complete Series 1 adds no eternals group', () => {
  expect(getGroups({ ...base, statStone: series1(3, 3) })).not.toContain('filter_eternals_unowned')
})
test('matchesChampion: role, filters (AND) and search', () => {
  const groups = ['filter_owned', 'filter_shards', 'role_mage', 'role_support']
  const s = (o: Partial<FilterState>): FilterState => ({ filters: [], role: 'all', query: '', ...o })
  expect(matchesChampion(groups, "Kai'Sa", s({ role: 'support' }))).toBe(true)
  expect(matchesChampion(groups, "Kai'Sa", s({ role: 'tank' }))).toBe(false)
  expect(matchesChampion(groups, "Kai'Sa", s({ filters: ['filter_owned', 'filter_shards'] }))).toBe(true)
  expect(matchesChampion(groups, "Kai'Sa", s({ filters: ['filter_owned', 'filter_sale'] }))).toBe(false)
  expect(matchesChampion(groups, "Kai'Sa", s({ query: "  KAI'S " }))).toBe(true)
  expect(matchesChampion(groups, 'Nunu & Willump', s({ query: '& wil' }))).toBe(true)
  expect(matchesChampion(groups, "Kai'Sa", s({ query: 'zed' }))).toBe(false)
})
```

(`base` = the unowned fixture above with `statStone` replaced; `series1(owned, available)` builds the Series 1 stone.)

- [ ] **Step 3: Run the tests to verify they fail**

Run: `bun run test`
Expected: FAIL, cannot resolve `filterGroups`.

- [ ] **Step 4: Implement `getGroups` and `matchesChampion` in `filterGroups.ts`, add `roles` to `Champion`, add the two global types, and make `FilterUtility.getGroups(champion)` return `JSON.stringify(getGroups(champion))`**

- [ ] **Step 5: Run tests, typecheck and lint**

Run: `bun run test && bun run typecheck && bunx eslint . | tail -1`
Expected: tests PASS; typecheck exit 0; lint reports ≤ 40 problems.

- [ ] **Step 6: Commit**

```bash
git add package.json bun.lock src/types/global.d.ts src/assets/ts/classes/models/Champion.ts src/assets/ts/classes/utilities/filterGroups.ts src/assets/ts/classes/utilities/FilterUtility.ts tests/filterGroups.test.ts
git commit -m "✅ Add Vitest and testable filter groups with role support"
```

---

### Task 2: View helpers for stats, prices and skin tabs

**Files:**
- Create: `src/assets/ts/classes/utilities/viewModel.ts`
- Test: `tests/viewModel.test.ts`

**Interfaces:**
- Produces (`viewModel.ts`):
  - `progressPct(part: number, total: number): number`: `0` when `total <= 0`, else `part / total * 100` clamped to `[0, 100]`.
  - `formatPct(pct: number): string`: one decimal, trailing `.0` dropped: `"13.7%"`, `"100%"`, `"0%"`.
  - `type CountSource = Pick<CountUtility, 'skinsOwnedCount' | 'skinsNotOwnedCount' | 'skinShardCount' | 'skinShardLegendaryCount' | 'championOwnedCount' | 'championNotOwnedCount'>`
  - `type StatView = { value: string; total: string | null; pct: number; sub: string }`
  - `buildStats(c: CountSource): { skins: StatView; shards: StatView; champs: StatView }`. Numbers use `toLocaleString('en-US')`.
    - skins: value owned, total owned+notOwned, pct of owned, sub `"<notOwned> still to collect · <formatPct>"`.
    - shards: value shard count, total `null`, pct = legendary share of shards, sub `"<legendary> legendary"`.
    - champs: value owned, total owned+notOwned, pct of owned, sub `"Complete roster"` when notOwned is 0, else `"<notOwned> not owned"`.
  - `formatPrice(item: Skin | SkinShard): { label: string; discountPct: number | null }`. Same price source as today's `DOMUtility.calcSkinPrice`. Sale price first (`discountPct = Math.round(sale.prices[0].discount * 100)`), then the regular price (`discountPct = null`), else `"n/a"`. Currency suffix: `RP` → `RP`, anything else from the store (e.g. `IP`) → `BE`. Shards: `"<upgradeEssenceValue> OE"`, `discountPct = null`.
  - `type PanelTab = 'owned' | 'notOwned' | 'shards'`
  - `partitionSkins(c: Pick<Champion, 'skins' | 'skinShards'>): Record<PanelTab, Skin[] | SkinShard[]>`: owned skins, not-owned skins, shards; original order kept.

- [ ] **Step 1: Write the failing tests in `tests/viewModel.test.ts`**

`Skin`s are built with the real constructor (`new Skin({ id, name, tilePath: '', ownership: { owned }, skinType: '' } as SkinType, storeItem)`) so `instanceof` works. Same for `SkinShard`.

```ts
test('progressPct / formatPct', () => {
  expect(progressPct(0, 0)).toBe(0)
  expect(progressPct(5, 2)).toBe(100)
  expect(formatPct(progressPct(198, 1450))).toBe('13.7%')
  expect(formatPct(100)).toBe('100%')
  expect(formatPct(0)).toBe('0%')
})
test('buildStats', () => {
  const s = buildStats({ skinsOwnedCount: 198, skinsNotOwnedCount: 1252, skinShardCount: 42,
    skinShardLegendaryCount: 8, championOwnedCount: 162, championNotOwnedCount: 0 })
  expect(s.skins).toMatchObject({ value: '198', total: '1,450', sub: '1,252 still to collect · 13.7%' })
  expect(s.shards).toMatchObject({ value: '42', total: null, sub: '8 legendary' })
  expect(s.champs).toMatchObject({ value: '162', total: '162', pct: 100, sub: 'Complete roster' })
  expect(buildStats({ ...zero, championOwnedCount: 160, championNotOwnedCount: 2 }).champs.sub).toBe('2 not owned')
  expect(buildStats(zero).skins.sub).toBe('0 still to collect · 0%')
})
test('formatPrice', () => {
  expect(formatPrice(skin({ sale: { prices: [{ cost: 810, currency: 'RP', discount: 0.4 }] }, prices: [{ cost: 1350, currency: 'RP', discount: 0 }] })))
    .toEqual({ label: '810 RP', discountPct: 40 })
  expect(formatPrice(skin({ sale: null, prices: [{ cost: 1350, currency: 'RP', discount: 0 }] }))).toEqual({ label: '1350 RP', discountPct: null })
  expect(formatPrice(skin({ sale: null, prices: [{ cost: 6300, currency: 'IP', discount: 0 }] }))).toEqual({ label: '6300 BE', discountPct: null })
  expect(formatPrice(skin(undefined))).toEqual({ label: 'n/a', discountPct: null })
  expect(formatPrice(skin({ sale: null, prices: [] }))).toEqual({ label: 'n/a', discountPct: null })
  expect(formatPrice(shard(1050))).toEqual({ label: '1050 OE', discountPct: null })
})
test('partitionSkins keeps order', () => {
  const a = ownedSkin(1), b = unownedSkin(2), c = ownedSkin(3), sh = shard(10)
  expect(partitionSkins({ skins: [a, b, c], skinShards: [sh] })).toEqual({ owned: [a, c], notOwned: [b], shards: [sh] })
})
```

(`zero` = all counts 0; `skin(storeItem)`, `ownedSkin(id)`, `unownedSkin(id)`, `shard(oe)` are local fixture builders.)

- [ ] **Step 2: Run to verify failure**

Run: `bun run test`
Expected: FAIL, cannot resolve `viewModel`.

- [ ] **Step 3: Implement the five functions and two types in `viewModel.ts`**

- [ ] **Step 4: Run tests, typecheck, lint**

Run: `bun run test && bun run typecheck && bunx eslint . | tail -1`
Expected: PASS; exit 0; ≤ 40 problems.

- [ ] **Step 5: Commit**

```bash
git add src/assets/ts/classes/utilities/viewModel.ts tests/viewModel.test.ts
git commit -m "✅ Add tested view helpers for stats, prices and skin tabs"
```

---

### Task 3: New main screen (title bar, stats, toolbar, grid, loading, error)

**Files:**
- Modify: `index.html` (new skeleton; keep the existing `#modal` block unchanged for now)
- Create: `src/assets/css/app.css`
- Create: `src/assets/ts/icons.ts`
- Modify: `src/renderer.ts` (imports)
- Modify: `src/assets/ts/classes/models/Champion.ts` (`render`, remove `addButtons`)
- Modify: `src/assets/ts/classes/utilities/FilterUtility.ts`
- Modify: `src/assets/ts/classes/utilities/DOMUtility.ts` (`renderCounts`, `renderChampionList`, `handleFilters`, `handleEvents`, `renderConnectionError`)
- Modify: `package.json` (add `@fontsource-variable/inter`, `@fontsource/space-grotesk`)

**Interfaces:**
- Consumes: `getGroups`, `matchesChampion`, `FilterState`, `RoleKey` (Task 1); `buildStats`, `progressPct` (Task 2).
- Produces (DOM contract used by Task 4 and by the CSS):
  - Title bar `.titlebar` (drag region) with `button.minimize` and `button.quit` (existing handlers keep these classes).
  - Stats: `[data-stat="skins" | "shards" | "champs"]`, each containing `.stat-value`, `.stat-total`, `.stat-bar > span` (width = pct %), `.stat-sub`.
  - Toolbar: `input#search`; `button.role-tab[data-role="<RoleKey>"]` with `aria-pressed`; `button.chip[data-filter="<FilterKeyType>"]` with `aria-pressed`.
  - `#champion-count`, grid `#champion-grid.filter-grid`, loading `#grid-loading`, empty message `#grid-empty` (`hidden` unless 0 visible).
  - Card: `.filter-grid-item[data-groups][data-name] > button.champ-card[data-champion-id]` with inline `--role-color`.
  - Error screen `#error-screen` (`hidden` attribute until shown), button `#retry`.
- Produces (`icons.ts`): `export const icons: Record<'mark' | 'minimize' | 'close' | 'search' | 'alert', string>`, inline stroke SVG strings with `aria-hidden="true"`.
- Produces (`FilterUtility`): `filter(state: FilterState): number`, returns the visible count and writes it into `#champion-count`.
- Produces (`DOMUtility`): `static roleColor(role: string): string`, returns the CSS variable for a lower-cased LCU role (`var(--role-mage)` …), `var(--muted)` if unknown. Used by Task 4.

- [ ] **Step 1: Install the fonts from Windows**

Run: `powershell.exe -NoProfile -Command 'Set-Location D:\Dateien\Development\ElectronJS\lolskinanalyst; bun add @fontsource-variable/inter @fontsource/space-grotesk'`
Expected: both in `dependencies`.

- [ ] **Step 2: Write `icons.ts`, `app.css` and the new `index.html` skeleton**

Layout, sizes and tokens follow the spec's "Layout" and "Visual tokens" sections and the prototype: 36 px title bar; 3-column stat cards; toolbar row 1 = search (220 px) + role segmented control, row 2 = 7 chips; 6-column grid scrolling in the remaining height; 6 px scrollbars. Spinner and focus ring use the accent colour; cards lift slightly on hover (surface `#1a1e29`, border `#353b4d`). Until `renderCounts` runs, stat values show a muted "–" and the bars are empty. `app.css` uses custom properties (`--bg`, `--surface`, `--border`, `--border-raised`, `--text`, `--muted`, `--accent`, `--role-<role>`) and native nesting. Static icons are inlined in the HTML; the error screen icon is `icons.alert`.

- [ ] **Step 3: Switch `renderer.ts` imports**

Import `@fontsource-variable/inter`, `@fontsource/space-grotesk/500.css`, `@fontsource/space-grotesk/600.css` and `./assets/css/app.css`. Keep `bootstrap.min.css` and the tippy CSS until Task 4 (the old modal still needs them). Remove `fontawesome.min.css` and `main.min.css`.

- [ ] **Step 4: Rewrite `Champion.render(domUtility)` for the card contract**

Card shows the icon (`imageData`), name, `"<owned> / <skins.length> skins"`, a 4 px bar at `progressPct`, and badges: `"<n> shard"`/`"<n> shards"`, `"Sale"` (when `getGroups` has `filter_sale`), `"Not owned"`. Click calls `domUtility.openModal('showOwnedSkins', this)` for now (Task 4 swaps in the panel). `data-groups` = `JSON.stringify(getGroups(this))`; `data-name` = name.

- [ ] **Step 5: Update `FilterUtility.filter` and `DOMUtility`**

`filter(state)` filters Shuffle items with `matchesChampion(JSON.parse(el.dataset.groups), el.dataset.name, state)` and toggles `#grid-empty`. `DOMUtility` keeps one `FilterState` (`filters: []`, `role: 'all'`, `query: ''`): chips toggle membership and `aria-pressed`; role tabs set the role and `aria-pressed`; `#search` `input` sets the query. Each change calls `filter`. `renderCounts` fills the stat cards from `buildStats(this.counter)`. `renderChampionList` hides `#grid-loading` and drops the tippy call for cards. `renderConnectionError` removes `hidden` from `#error-screen`; `#retry` reloads.

- [ ] **Step 6: Verify**

Run: `bun run test && bun run typecheck && bunx eslint . | tail -1`, then package from Windows: `powershell.exe -NoProfile -Command 'Set-Location D:\Dateien\Development\ElectronJS\lolskinanalyst; bun run package 2>&1 | Select-String "Packaging application|rror"'`
Expected: PASS; exit 0; ≤ 40 problems; `√ Packaging application`.

- [ ] **Step 7: Commit**

```bash
git add index.html src/assets/css/app.css src/assets/ts/icons.ts src/renderer.ts src/assets/ts/classes package.json bun.lock
git commit -m "💄 Redesign main screen: stats cards, toolbar, champion grid, error screen"
```

---

### Task 4: Skins panel, and remove Bootstrap, Font Awesome, tippy and old styles

**Files:**
- Modify: `index.html` (replace `#modal` with the panel markup)
- Modify: `src/assets/css/app.css` (panel styles)
- Modify: `src/assets/ts/classes/utilities/DOMUtility.ts` (panel controller; remove modal, `calcSkinPrice`, `handleTooltips`)
- Modify: `src/assets/ts/classes/models/Champion.ts` (card click opens the panel)
- Modify: `src/renderer.ts` (drop bootstrap and tippy CSS)
- Modify: `src/types/global.d.ts` (remove `BootstrapModalType`)
- Modify: `package.json` (remove `bootstrap`, `@types/bootstrap`, `tippy.js`)
- Delete: `src/assets/css/main.scss`, `src/assets/css/main.min.css`, `src/assets/css/ext/`, `src/assets/css/webfonts/`, `src/assets/js/ext/`, `src/assets/fonts/Exo2-Regular.ttf`

**Interfaces:**
- Consumes: `partitionSkins`, `formatPrice`, `PanelTab` (Task 2); `DOMUtility.roleColor`, card contract (Task 3); `getChampionSkinSplashUrlFromId` (existing).
- Produces (`DOMUtility`): `openPanel(champion: Champion, tab: PanelTab = 'owned'): void`, `closePanel(): void`.
- Panel DOM: `#panel-scrim`, `#panel[aria-hidden]` (400 px, right side, below the title bar), header (icon, name, `"<Role> · <owned> of <total> skins owned"`, close button `aria-label="Close"`), `button.panel-tab[data-tab="<PanelTab>"]` labelled `"Owned <n>"`, `"Not owned <n>"`, `"Shards <n>"` with `aria-pressed`, tile grid `#panel-tiles` (2 columns), empty message "Nothing here yet.".

- [ ] **Step 1: Remove the packages from Windows and delete the vendored files**

Run: `powershell.exe -NoProfile -Command 'Set-Location D:\Dateien\Development\ElectronJS\lolskinanalyst; bun remove bootstrap @types/bootstrap tippy.js'`, then `git rm -r` the paths under Delete.
Expected: `rg -n "bootstrap|tippy|fontawesome|fa-" src index.html` finds nothing except code still to be replaced in this task.

- [ ] **Step 2: Build the panel markup and styles**

Scrim and panel per the spec (dimmed scrim, slide-in under 200 ms). Tile = splash image (`object-fit: cover`, ~92 px tall, surface-coloured background while loading), name (wraps to 2 lines), price label or `"Owned"` on the Owned tab, discount badge `"−<n> %"` when `discountPct` is set.

- [ ] **Step 3: Implement `openPanel` / `closePanel` in `DOMUtility`**

`openPanel` fills the header, the tab counts from `partitionSkins`, renders the tab's tiles immediately with empty `<img>` elements, then resolves splash URLs and sets each `src`. A render token (an incrementing number stored on the instance, captured per render) makes late splash results from an older render get dropped. Close on the close button, a scrim click, and `Escape` (one `keydown` listener added on open, removed on close). Tab buttons call `openPanel(champion, tab)`. The `Champion` card click calls `domUtility.openPanel(this)`.

- [ ] **Step 4: Remove the modal leftovers**

Delete `initModal`, `openModal`, `renderImageTiles`, `calcSkinPrice`, `handleTooltips` and the `bootstrap`/`tippy` imports from `DOMUtility`; remove `BootstrapModalType` from `global.d.ts`; remove the bootstrap and tippy CSS imports from `renderer.ts`.

- [ ] **Step 5: Verify**

Run: `bun run test && bun run typecheck && bunx eslint . | tail -1`, package from Windows as in Task 3 Step 6, and `git status --short` shows the deletions.
Expected: PASS; exit 0; ≤ 40 problems; `√ Packaging application`.

- [ ] **Step 6: Commit**

```bash
git add -A index.html src package.json bun.lock
git commit -m "💄 Replace skins modal with slide-in panel; drop Bootstrap, Font Awesome and tippy"
```

---

### Task 5: Cache DDragon lookups, then verify everything end to end

**Files:**
- Modify: `src/assets/ts/classes/utilities/DDragon.ts`
- Test: `tests/ddragon.test.ts`

**Interfaces:**
- Produces: `getLatestDDragonVersion()` and `getChampionMapping(version)` keep their signatures, but cache the in-flight promise in module scope (the version once; the mapping per version). A rejected promise is evicted so the next call retries. `__resetDDragonCache(): void` is exported for tests only.

- [ ] **Step 1: Write the failing tests in `tests/ddragon.test.ts`**

```ts
beforeEach(() => __resetDDragonCache())
test('version is fetched once for concurrent and later calls', async () => {
  const fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => ['16.24.1', '16.24.0'] })
  vi.stubGlobal('fetch', fetch)
  const [a, b] = await Promise.all([getLatestDDragonVersion(), getLatestDDragonVersion()])
  expect([a, b, await getLatestDDragonVersion()]).toEqual(['16.24.1', '16.24.1', '16.24.1'])
  expect(fetch).toHaveBeenCalledTimes(1)
})
test('mapping is cached per version', async () => {
  const fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ data: { Ahri: { id: 'Ahri', key: '103', name: 'Ahri' } } }) })
  vi.stubGlobal('fetch', fetch)
  await getChampionMapping('1'); await getChampionMapping('1'); await getChampionMapping('2')
  expect(fetch).toHaveBeenCalledTimes(2)
})
test('a failed fetch is not cached', async () => {
  const fetch = vi.fn()
    .mockResolvedValueOnce({ ok: false, status: 503 })
    .mockResolvedValueOnce({ ok: true, json: async () => ['16.24.1'] })
  vi.stubGlobal('fetch', fetch)
  await expect(getLatestDDragonVersion()).rejects.toThrow()
  await expect(getLatestDDragonVersion()).resolves.toBe('16.24.1')
})
```

- [ ] **Step 2: Run to verify failure**

Run: `bun run test`
Expected: FAIL, `__resetDDragonCache` is not exported.

- [ ] **Step 3: Implement the caching in `DDragon.ts`**

- [ ] **Step 4: Run all checks**

Run: `bun run test && bun run typecheck && bunx eslint . | tail -1`, then package from Windows.
Expected: all PASS; exit 0; ≤ 40 problems; `√ Packaging application`.

- [ ] **Step 5: Commit**

```bash
git add src/assets/ts/classes/utilities/DDragon.ts tests/ddragon.test.ts
git commit -m "⚡️ Cache DDragon version and champion mapping"
```

- [ ] **Step 6: Manual check with League running (owner)**

From Windows, `bun run start`. Confirm:
- The stats match the old app's numbers.
- Each chip and role tab narrows the grid, and the count updates.
- Search works for "kai" and "nunu".
- Cards show the icon, skins ratio and badges.
- The panel opens and closes (button, scrim, Esc), and the tabs show the right counts and prices.
- Quickly clicking a second champion while splashes load shows only that champion's tiles.
- With League closed, the error screen shows and Retry works.
