# Changelog

## Unreleased

## 0.1.6 — 2026-12-05 (Asia/Manila)

Windows Authenticode publisher signing remains absent. Tauri updater signatures authenticate in-app updates separately and do not establish a verified Windows publisher identity.

- Run automatic cleanup through the administrator helper approved by a manual cleanup, without requiring the dashboard itself to run as administrator. Automation pauses while Preferences is open — rechecked at dispatch under the settings lock — and never prompts in the background: when the approved helper exits, it waits for a new manual approval. An attempt denied before dispatch or whose request failed before it was written to the helper is marked `request-not-sent` and rearms its trigger; a failed helper launch and an exchange that failed after the request was written keep the trigger consumed, since launching may keep failing and the cleanup may have run. Rearming restores both the threshold trigger and interval eligibility, never crosses attempts or superseded settings, and refusals at admission — the Preferences pause or a busy cleanup slot — retry later without consuming a trigger. Dispatch reads the saved cleanup regions at the moment it runs.
- Apply saved warning and danger levels to the tray icon colors as well as its tooltip, including when thresholds change without a change in the displayed percentage.
- Record keyboard shortcuts when Windows supplies a key name without a physical key code.
- Stop `npm test` and `npm run lint` from picking up the git-ignored `validation/` release-candidate copies, which caused spurious test failures and an eslint crash.
- Update the coordinated Tauri stack to 2.13.0 (npm `@tauri-apps/api` and CLI 2.13.0, Rust `tauri` 2.13.0, notification plugin 2.8.1, single-instance 2.5.5; the updater stays at 2.14.1) and ZIP to 9.9.0, still above the 9.0.5 packaging gate. Refresh dev toolchain dependencies (eslint, typescript-eslint, vite, vitest, plugin-react, jest-dom 8, jsdom 31, `@types/*`), fix the cross-spawn critical advisory, and update cookie, url, rustix, and two yanked crates in the locked dependency graph; `npm audit` and `cargo audit` now report no vulnerabilities. TypeScript stays on 6.0.3 because typescript-eslint does not yet support the TS 7.0 API.

Cleanup follows the 0.1.5 support policy: native x64 Windows 11 clients from build 26200 onward, with the cleanup API checked at runtime; other builds remain in monitoring mode. In-app updates continue to require a Tauri updater signature and a matching signed version.

## 0.1.5 — 2026-11-20 (Asia/Manila)

- Restore cleanup on Windows 11 26H2 (build 26300). On native x64 Windows clients, use build 26200 as a minimum and check for the Windows cleanup API at runtime.
- Show an unsupported result for individual cleanup operations when Windows rejects their API class or layout. Add a read-only cleanup diagnostic for compatibility reports.
- Apply the reviewed npm and Rust dependency bumps. Update ESLint and TypeScript ESLint to resolve minimatch 11.0.9 and fix [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) in the development tools.

Tauri updater signatures authenticate in-app updates. The Windows installer has no Authenticode publisher signature.

## 0.1.4 — 2026-10-30 (Asia/Manila)

Windows Authenticode publisher signing remains absent. Tauri updater signatures authenticate in-app updates separately and do not establish a verified Windows publisher identity.

- Update Tauri's updater from 2.14.0 to 2.14.1 and ZIP from 4.6.1 to 9.1.3, fixing the [ZIP parser-differential advisory (GHSA-m665-v7pm-7grj)](https://github.com/advisories/GHSA-m665-v7pm-7grj), [symlink-extraction allocation advisory (GHSA-q7v9-x93c-xqv3)](https://github.com/advisories/GHSA-q7v9-x93c-xqv3), and [AES authentication advisory (GHSA-8hxf-qr8p-62x4)](https://github.com/advisories/GHSA-8hxf-qr8p-62x4).
- Reject ZIP versions below 9.0.5 and prerelease versions in the Windows dependency graph during Source checks and Package.

Cleanup remains limited to Windows 11 x64 build 26200; other builds remain in monitoring mode. In-app updates continue to require a Tauri updater signature and a matching signed version.

## 0.1.3 — 2026-10-30 (Asia/Manila)

Windows Authenticode publisher signing remains absent. Tauri updater signatures authenticate in-app updates separately and do not establish a verified Windows publisher identity.

- Add a custom chart-duration dropdown with eight ranges: 30 minutes, 1 hour, 2 hours, 4 hours, 8 hours, 16 hours, 1 day, and 2 days.
- Retain up to 48 hours of in-memory history for the current app session, bounded to 9,816 snapshots. The recent hour uses one-second buckets; older five-minute buckets preserve first and last readings, per-series minima and maxima, and unavailable readings.
- Include dates in chart labels, inspected readings, and cleanup timestamps for one-day and two-day ranges.
- Add a warm graphite and moss dark palette with copper accents across the dashboard, preferences, dropdowns, and cleanup details.
- Add Light, Dark, and System choices under Preferences → General → Appearance, with immediate preview, Save to persist across launches, and Cancel to restore the saved appearance.
- Keep older preferences compatible by defaulting a missing appearance setting to System. System follows Windows appearance changes while the app runs.
- Keep monitoring live after a backward Windows clock correction by restarting the affected session history.

Cleanup remains limited to Windows 11 x64 build 26200; other builds remain in monitoring mode. Session history is not saved to disk and clears when the app quits.

## 0.1.2 — 2026-10-28

- Clean memory from the tray icon's right-click menu using saved cleanup regions.
- Show the running app version in Preferences under General → Updates.

Cleanup remains limited to Windows 11 x64 build 26200; other builds remain in monitoring mode. Windows Authenticode signing remains absent.

## 0.1.1 — 2026-10-27

- Optional Start with Windows setting, with registration in Windows Startup Apps.
- Reuse administrator approval for memory cleanup throughout an app session.
- Opt-in automatic updates, off by default, with a Tauri updater signature and `latest.json` in the manual packaging artifact. Windows Authenticode signing remains absent; 0.1.0 users need one manual installer upgrade.
- Improved frosted-glass styling for cleanup detail popovers.

Cleanup remains limited to Windows 11 x64 build 26200. The installer remains unsigned for Windows publisher identity. Artifact checks do not establish successful automatic update installation.

## 0.1.0 — 2026-10-26

Initial Windows x64 release.

- Physical Memory, Pagefile, and System Working Set graphs with up to one hour of history.
- Live physical-memory percentage in the system tray and monitoring while the dashboard is closed.
- Eight configurable memory-cleanup targets, with results and follow-up measurements shown on the graphs.
- Optional threshold/interval cleanup, global shortcut, tray actions, and result notifications.
- A light interface with glass panels, custom window controls, keyboard support, and reduced-motion fallbacks.
- Local preferences and a short-lived elevated helper for cleanup.
- A per-user Windows installer, SHA-256 checksum, and manual packaging workflow.

Cleanup is enabled on Windows 11 x64 build 26200. The installer is unsigned; broader compatibility and controlled performance comparisons remain unverified.
