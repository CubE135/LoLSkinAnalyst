# About Dialog Implementation Plan

**Goal:** An About dialog, opened from the title bar, that shows the app version and GitHub links.

**Architecture:** Static markup in `index.html`. The dialog opens and closes declaratively (`command="show-modal"`, `closedby="any"`), so it works without any data loaded. The main process sends allowed links to the default browser.

**Spec:** `docs/superpowers/specs/2026-12-15-about-dialog-design.md`

## Global Constraints

- No new dependencies.
- Repository URL: `https://github.com/CubE135/LoL-SkinAnalyst`
- The version comes only from `package.json`.

## Review Focus

- Escape with the panel and About both open: closes only About.
- About on the connection error screen: opens above it.
- Lookalike URLs (`github.com.evil.com`, `LoL-SkinAnalyst-evil`): never opened.

### Task 1: External links

**Files:** create `src/externalLinks.ts`, `tests/externalLinks.test.ts`; modify `src/main.ts`

- [ ] Test `isAllowedExternalUrl(url: string): boolean`: true for the repository and its issues page; false for lookalikes, `http:`, `file:` and invalid URLs.
- [ ] Implement it, then deny all new windows in `main.ts` and pass allowed URLs to `shell.openExternal`.

### Task 2: Dialog

**Files:** modify `vite.renderer.config.mts`, `index.html`, `src/assets/ts/icons.ts`, `src/assets/css/app.css`, `src/assets/ts/classes/utilities/DOMUtility.ts`

- [ ] Define `import.meta.env.APP_VERSION` from `package.json` and use `%APP_VERSION%` in `index.html`.
- [ ] Add the `info` icon, title bar button, dialog markup and styles.
- [ ] Make `onPanelKeydown` return early while a dialog is open.
- [ ] Verify in a browser: version, open, all three ways to close, Escape with the panel open, error screen.
- [ ] Run tests, typecheck, lint and a renderer build.
