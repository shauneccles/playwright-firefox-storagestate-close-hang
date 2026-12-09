# Firefox: `storageState()` never settles when `close()` runs beside it

Minimal reproduction for a Playwright bug report. Playwright 1.65.2 with its own Firefox (firefox-1572), headless, on Linux.

```sh
npm install
npx playwright install firefox
npm run repro            # storageState() then close() after 0-300 ms, 3 rounds; exits 1 if any storageState() hung
npm run repro:protocol   # Browser.newPage and Browser.removeBrowserContext back to back; exits 1 if newPage hung
```

`browserContext.storageState()` opens a page to read each visited origin's localStorage. If `browserContext.close()` removes the context while that page is still opening, Juggler's `TargetRegistry` tab-open listener finds no context (`cannot find context for userContextId`), no `PageTarget` is made, and `_newPageInternal` waits in `waitForWindowReady()` or `_waitForTarget()` for good, so `Browser.newPage` and `storageState()` never settle.
