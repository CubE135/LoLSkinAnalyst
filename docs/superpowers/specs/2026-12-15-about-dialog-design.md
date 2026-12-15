# About dialog

## Intent

Show the app version inside the app, in a small About dialog that keeps the
title bar uncluttered. The user chose About over showing the version directly in
the title bar.

## Goals

- An info button in the title bar, left of minimize, opens the dialog. It also
  works on the connection error screen and before data has loaded.
- The dialog shows the logo, app name, version, links to the GitHub repository
  and its issues page, the license and the author.
- It closes with the close button, Escape or a click outside.

## Non-goals

Settings, update check, changelog.

## Approaches

- **Version in the title bar:** always visible and the smallest change, but adds
  permanent clutter.
- **About dialog (chosen):** cleaner, and gives the GitHub links a home. The
  version is one click away.
- **Footer:** takes height from the champion grid for one short string.

## Details

- **Version source:** Vite fills in `version` from `package.json` at build time.
  `app.getVersion()` over IPC would give the same number with more code.
- **Dialog:** native `<dialog>` with `showModal()`, which provides the focus trap,
  Escape handling and stacking above the panel, lightbox and error screen.
- **Links:** the main process denies every new window and passes only this
  repository's GitHub URLs to the default browser.
- **Escape:** the champion panel listens for keys on `document`. It must ignore
  them while the About dialog is open, so one press closes only the dialog.
