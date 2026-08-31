# LEAP remediation tracker

Updated 31 August 2026. Baseline: [full audit](<C:/xampp/htdocs/Leap Profile/audit/PROJECT-AUDIT-2026-08-31.md>).

**Not production-ready.** 12 of 36 finding groups are verified locally within the scopes below; 24 remain open, partially implemented or awaiting verification. Two critical finding groups remain open. A finding marked verified is not a certification of production hosting, privacy compliance or exhaustive device compatibility.

## Completed checkpoints

1. **Credentials and registration (C02, H03, H04):** removed distributed owner passwords and passcode login. Server accounts use scrypt hashes and expiring HTTP-only sessions. Both signup entrypoints create an account, profile and session in one database transaction. API tests cover forgery, duplicate signup, rollback, login rotation, rejection and revocation. Synthetic browser signup and reload preserved the matching profile.
2. **Profile integrity (H05, H06):** all eleven previously discarded fields survive authorized save/reload. Invalid field types and null values are rejected without changing existing records. Old browser profile loaders/savers and the suggestion fallback were removed. Historical browser data is preserved for a separate reviewed migration; it is not imported or trusted.
3. **Print injection (H09):** escaped profile-controlled print-title text. Two regression tests cover title breakout, Arabic and entities. PDF rendering fidelity remains separate.
4. **Navigation (M01, M02):** immutable profile IDs replace name-derived links. Tests cover invalid tabs, Arabic/duplicate names and route precedence. Browser profile refresh, Back/Forward and an address save/reload passed before the later code-splitting changes.
5. **Production startup and HTTP delivery (H11, M12, M13):** production launcher refuses missing HTTPS origin/PostgreSQL; server bundles live outside public output. Four HTTP tests verify gzip, cache policy, CSP/HSTS/nosniff, deep links, blocked server files/dotfiles and unknown-path 404s. Private APIs remain uncached and outside public compression.
6. **Calendar export (M04):** uses actual event time and the explicit program time zone (Asia/Damascus for older records), supports overnight/all-day events, escapes and folds content, and rejects invalid times. Four export tests passed.

## Implemented improvements still under verification

- **Calendar dates/progress (M05):** opens on the current month, uses local calendar dates, preserves 0%, requires actual start/target dates, and no longer creates invented completed milestones. Utility checks passed and the new form fields were observed. Submission automation stalled, so end-to-end creation remains unverified. Validation errors now display inline.
- **Initial loading (M11):** views load separately; PDF tools load on export. Entry + home + static dependency JavaScript measures **393,826 bytes raw / 114,385 bytes gzip**, compared with the preceding 2,161,000-byte main chunk. This is a build measurement, excluding CSS/fonts/images/API payloads. The dashboard chunk is still approximately 687 kB raw. Browser smoke checks after splitting and real Web Vitals remain pending.
- **Regression gates (M15):** strict TypeScript, 33 tests, a 200 kB initial-home gzip budget and a GitHub Actions workflow added. Local checks pass; hosted CI has not run.
- **Database lifecycle:** owner bootstrap is atomic and unique; it does not mint a browser session. An exclusive lock prevents concurrent writers to the development database. Both are covered by tests.

## Finding status

| Finding | Status | Evidence / remaining work |
|---|---|---|
| C01 Trusted authorization | In progress | Server authentication/profile policies tested. Visits, settings, calendar and other mutations still need server authority. |
| C02 Exposed/plaintext credentials | Verified locally | Credentials removed from client, hashes and HTTP-only sessions implemented, obsolete auth keys retired. Provision a real owner securely; rotate previously exposed/reused credentials. Recovery/MFA remain release work. |
| C03 Sensitive records | In progress | New profiles are server-backed and responses filtered; no new local profile/draft persistence. Legacy-device cleanup, reviewed field policies, attachments and other data paths remain. |
| H01 Shared persistence | In progress | Accounts/profiles persisted. Other modules remain browser-local; production PostgreSQL and legacy migration not verified. |
| H02 Approval | In progress | Server profiles enforce status/city scope; remaining feature gates not complete. |
| H03 Orphan signup | Verified locally | Transactional signup; browser reload and forced rollback tests. |
| H04 Registration identity mismatch | Verified locally | Unified registration, one UUID, duplicate failures cannot create a second profile. |
| H05 Profile hydration loss | Verified locally | All eleven affected fields round-trip through the API. |
| H06 Malformed browser collection fallback | Verified locally | Unsafe profile loader/saver removed; startup/suggestions cannot reset browser collections. Invalid server updates rejected. Historical migration remains H01. |
| H07 False save success / attachments | In progress | Profile save awaits acknowledgement and displays errors. Protected file storage and remaining local saves unfinished. |
| H08 Stale drafts / concurrent writes | In progress | Local drafts removed; concurrent revision conflicts tested. Complete unsaved-navigation/recovery UX still needed. |
| H09 Print HTML injection | Verified locally | Two print-security tests pass. |
| H10 Acting vs viewed identity | In progress | Navbar cannot change identity; main calendar gets logged-in profile. Other identity paths and server ownership remain. |
| H11 Development production start | Verified locally | Build/start checks fail closed; production server bundle outside dist. |
| M01 Route behavior | Verified locally | Three utility tests; browser refresh/Back/Forward passed. Later lazy-loading smoke checks remain M11. |
| M02 Arabic/duplicate slugs | Verified locally | New links use immutable unique IDs; ambiguous legacy name links fail safely. |
| M03 Empty collections / seed revival | Open | Calendar, initiatives, settings and chess still need migration/empty-state handling. |
| M04 Calendar export times | Verified locally | Actual zoned times; overnight/all-day, invalid input, escaping and UTF-8 folding tested. |
| M05 Calendar dates / progress | In progress | Code and utility tests pass; browser creation check pending after automation timeout. |
| M06 Online chess | Open | Requires real shared game transport/authority. |
| M07 Chess lifecycle/history | Open | |
| M08 Puzzle definitions | Open | |
| M09 Fabricated statistics | Open | |
| M10 Submission delivery | Open | |
| M11 Initial bundle weight | In progress | Entry/home 394 kB raw, 114 kB gzip; budget passes. Dashboard splitting and browser/real-device checks remain. |
| M12 Compression/cache | Verified locally | Public gzip/cache tests pass; private API excluded. Deployment still needs verification. |
| M13 Deployment hardening | Verified locally | Production security headers and file/route exposure tested in middleware. Actual proxy/TLS remains M14. |
| M14 Operations/recovery | Open | Production infrastructure, backups/restores, monitoring and release procedures not verified. |
| M15 Regression gates | In progress | 33 tests, strict TypeScript, bundle budget and CI workflow added. Hosted CI/browser coverage pending. |
| M16 Structure/state ownership | In progress | Server/auth/profile boundaries added; large components and remaining local state persist. |
| M17 Responsive layout | In progress | Tall profile sidebar corrected; full screen-width matrix not verified. |
| M18 Accessibility | Open | |
| M19 Arabic/RTL | Open | |
| L01 Dependency advisory | In progress | Active npm lock audit: zero known advisories. Old Bun lockfile remains and must be reconciled before release. |
| L02 PDF fidelity/accessibility | Open | |
| L03 External assets/dependencies | Open | |

## Validation at this checkpoint

- Strict TypeScript: passed.
- Test suite: **33 passed, 0 failed** (17 API, 2 database lifecycle, 2 print, 3 navigation, 5 calendar, 4 production HTTP).
- Client/server production build: passed; dashboard chunk-size warning remains.
- Home bundle budget: passed (114,385 / 200,000 gzip bytes).
- npm audit: zero known vulnerabilities in the active npm dependency tree.
- Production launcher guards: missing HTTPS origin and missing PostgreSQL both rejected; no public server bundle.
- Git whitespace check: passed.
- Browser: signup, session refresh, profile/address persistence and Back/Forward passed. Calendar form controls observed; later submission/navigation automation timed out. Post-splitting browser smoke test is outstanding.
- The temporary verification server was stopped; no production deployment or external messages were made. Synthetic account data remains only in the ignored verification database.
- Production PostgreSQL, TLS, backup restoration, horizontal scaling, real concurrent load, full responsive coverage and real-user Web Vitals: **not tested**.

## Next required work

1. Resume browser verification of calendar submission and lazy-loaded navigation; resolve any UI failures.
2. Move visits, calendar/initiatives and site settings to server storage with role/status/city policies, conflict handling and reliable save feedback.
3. Add protected attachments and a reviewed historical-data migration/recovery path.
4. Fix chess state/puzzles/statistics and replace simulated external submissions with verified delivery.
5. Finish dashboard performance, responsive/accessibility/Arabic and PDF verification.
6. Configure staging PostgreSQL/TLS, secure provisioning, shared rate limits, monitoring/backups and load tests before release.

Reference implementations: [iCalendar specification](https://www.rfc-editor.org/rfc/rfc5545), [React lazy loading](https://react.dev/reference/react/lazy), [GitHub checkout](https://github.com/actions/checkout), [GitHub Node setup](https://github.com/actions/setup-node). Runtime/source/test evidence above determines status; standards links are not proof of deployment readiness.
