# LEAP remediation tracker

Updated 31 August 2026. Baseline: [full audit](<C:/xampp/htdocs/Leap Profile/audit/PROJECT-AUDIT-2026-08-31.md>).

**Not production-ready.** 21 of 36 finding groups are verified locally within the scopes below; 15 remain open, partially implemented or awaiting verification. Two critical finding groups remain open. A finding marked verified is not a certification of production hosting, privacy compliance or exhaustive device compatibility.

## Completed checkpoints

1. **Credentials and registration (C02, H03, H04):** removed distributed owner passwords and passcode login. Server accounts use scrypt hashes and expiring HTTP-only sessions. Both signup entrypoints create an account, profile and session in one database transaction. API tests cover forgery, duplicate signup, rollback, login rotation, rejection and revocation. Synthetic browser signup and reload preserved the matching profile.
2. **Profile integrity (H05, H06):** all eleven previously discarded fields survive authorized save/reload. Invalid field types and null values are rejected without changing existing records. Old browser profile loaders/savers and the suggestion fallback were removed. Historical browser data is preserved for a separate reviewed migration; it is not imported or trusted.
3. **Print injection (H09):** escaped profile-controlled print-title text. Two regression tests cover title breakout, Arabic and entities. PDF rendering fidelity remains separate.
4. **Navigation (M01, M02):** immutable profile IDs replace name-derived links. Tests cover invalid tabs, Arabic/duplicate names and route precedence. Browser profile refresh, Back/Forward and an address save/reload passed before the later code-splitting changes.
5. **Production startup and HTTP delivery (H11, M12, M13):** production launcher refuses missing HTTPS origin/PostgreSQL; server bundles live outside public output. Four HTTP tests verify gzip, cache policy, CSP/HSTS/nosniff, deep links, blocked server files/dotfiles and unknown-path 404s. Private APIs remain uncached and outside public compression.
6. **Calendar export (M04):** uses actual event time and the explicit program time zone (Asia/Damascus for older records), supports overnight/all-day events, escapes and folds content, and rejects invalid times. Four export tests passed.

## Phase 2 checkpoint

See the [Phase 2 report](<C:/xampp/htdocs/Leap Profile/audit/PHASE-2-REPORT.md>) for all 12 selected findings and their evidence. **Nine are now verified locally; H02, H10 and M11 remain partial.**

- Fixed chess statistics, puzzle definitions, history/clocks/cancellation, empty collection handling, and unsaved navigation.
- Calendar initiative creation/reload now verified at 0% with the signed-in leader.
- Removed unused dependencies and the stale Bun lock; added media fallbacks/deferred video and split administration charts/chess.
- Expanded the quality gate to 57 tests and per-chunk limits; GitLab mirroring now depends on the same quality job.
- Safety review blocked the next synthetic-account sign-in. Pending/admin browser checks need explicit authorization; no bypass was attempted.

## Finding status

| Finding | Status | Evidence / remaining work |
|---|---|---|
| C01 Trusted authorization | In progress | Server authentication/profile policies tested. Visits, settings, calendar and other mutations still need server authority. |
| C02 Exposed/plaintext credentials | Verified locally | Credentials removed from client, hashes and HTTP-only sessions implemented, obsolete auth keys retired. Provision a real owner securely; rotate previously exposed/reused credentials. Recovery/MFA remain release work. |
| C03 Sensitive records | In progress | New profiles are server-backed and responses filtered; no new local profile/draft persistence. Legacy-device cleanup, reviewed field policies, attachments and other data paths remain. |
| H01 Shared persistence | In progress | Accounts/profiles persisted. Other modules remain browser-local; production PostgreSQL and legacy migration not verified. |
| H02 Approval | Partial | View/action/notification approval gates and completed-versus-approved display corrected; role/status API tests pass. Server authority for remaining local modules and pending-account browser check outstanding. |
| H03 Orphan signup | Verified locally | Transactional signup; browser reload and forced rollback tests. |
| H04 Registration identity mismatch | Verified locally | Unified registration, one UUID, duplicate failures cannot create a second profile. |
| H05 Profile hydration loss | Verified locally | All eleven affected fields round-trip through the API. |
| H06 Malformed browser collection fallback | Verified locally | Unsafe profile loader/saver removed; startup/suggestions cannot reset browser collections. Invalid server updates rejected. Historical migration remains H01. |
| H07 False save success / attachments | In progress | Profile save awaits acknowledgement and displays errors. Protected file storage and remaining local saves unfinished. |
| H08 Stale drafts / concurrent writes | Verified locally | Server conflict checks plus explicit unsaved-edit dialog. Browser Keep editing preserves data; Discard resumes navigation; save-in-flight protection and guard tests pass. |
| H09 Print HTML injection | Verified locally | Two print-security tests pass. |
| H10 Acting vs viewed identity | Partial | Authenticated ID propagated through calendar/chess; no first-profile fallback; RSVP IDs and read-only actor fields. Remaining local mutations still need server-derived identity. |
| H11 Development production start | Verified locally | Build/start checks fail closed; production server bundle outside dist. |
| M01 Route behavior | Verified locally | Three utility tests; browser refresh/Back/Forward passed. Later lazy-loading smoke checks remain M11. |
| M02 Arabic/duplicate slugs | Verified locally | New links use immutable unique IDs; ambiguous legacy name links fail safely. |
| M03 Empty collections / seed revival | Verified locally | Explicit empty collections preserved; no default-group revival; empty quote rendering safe. Loader/render tests pass. |
| M04 Calendar export times | Verified locally | Actual zoned times; overnight/all-day, invalid input, escaping and UTF-8 folding tested. |
| M05 Calendar dates / progress | Verified locally | Current-month date/progress controls and synthetic initiative creation/reload at 0% verified. Submitted dates read directly; no fabricated milestones. Browser-local persistence remains H01. |
| M06 Online chess | Open | Requires real shared game transport/authority. |
| M07 Chess lifecycle/history | Verified locally | PGN history/final move preserved, delayed work cancelled, elapsed clocks and duplicate-result protection; five lifecycle tests. Online transport remains M06. |
| M08 Puzzle definitions | Verified locally | Eight puzzle solution/objective tests pass; seven corrected definitions versioned; invalid replies cannot award completion. |
| M09 Fabricated statistics | Verified locally | No generated match history or name-based ratings; sample exclusion/deduplication/chronology tested; unverified practice scores labeled clearly. |
| M10 Submission delivery | Open | |
| M11 Initial bundle weight | Partial | Home graph 396,253 raw / 115,159 gzip bytes; largest chunk 414,643 bytes. Charts/chess split and budgets pass; final admin/chess browser checks and real-device Web Vitals outstanding. |
| M12 Compression/cache | Verified locally | Public gzip/cache tests pass; private API excluded. Deployment still needs verification. |
| M13 Deployment hardening | Verified locally | Production security headers and file/route exposure tested in middleware. Actual proxy/TLS remains M14. |
| M14 Operations/recovery | Open | Production infrastructure, backups/restores, monitoring and release procedures not verified. |
| M15 Regression gates | Verified locally (gate scope) | 57 tests, strict TypeScript, build/bundle/audit command and gated GitLab mirror. Hosted CI/branch protection not verified; comprehensive style lint remains future work. |
| M16 Structure/state ownership | In progress | Server/auth/profile boundaries added; large components and remaining local state persist. |
| M17 Responsive layout | In progress | Tall profile sidebar corrected; full screen-width matrix not verified. |
| M18 Accessibility | Open | |
| M19 Arabic/RTL | Open | |
| L01 Dependency advisory | Verified locally | Single npm lockfile, patched Vite 6.4.3, build tools moved to devDependencies; clean isolated npm ci --ignore-scripts and audit pass. |
| L02 PDF fidelity/accessibility | Open | |
| L03 External assets/dependencies | Verified locally (cleanup scope) | Unused packages/two font families removed; gallery fallback/lazy loading and safe selection; video deferred until click. External services remain; exhaustive outage/offline tests pending. |

## Validation at this checkpoint

- Strict TypeScript, 57 automated tests, client/server production build, both bundle budgets, and npm audit passed locally.
- Home graph: 115,159 / 200,000 gzip bytes. Largest JS chunk: 414,643 / 500,000 raw bytes. CSS/media/network/API costs excluded.
- Fresh isolated lockfile installation passed with lifecycle scripts disabled; workspace build passed with installed tooling. Temporary install directory removed.
- Browser verified approved synthetic leader calendar creation/reload, 0% progress and identity, profile/editor navigation, Keep editing, Discard-and-resume, Home/About, and deferred video.
- Pending/admin browser login was blocked by safety review; these checks remain unverified.
- Verification server stopped. No deployment, Git push, remote mirror or real-user migration performed.
- Production PostgreSQL/TLS, restoration, concurrent load, full responsive coverage and real-user Web Vitals remain untested.

## Next required work and decisions

1. Confirm calendar publishing policy (direct or administrator approval) and trainer scope (assigned leaders or all approved leaders).
2. Authorize local synthetic pending/owner sign-ins to finish the remaining browser checks.
3. Migrate visits, calendar/initiatives and settings to server storage with role/status/city policies and conflict-safe save feedback.
4. Add protected attachments and a reviewed historical-data migration/recovery path.
5. Implement real online chess/submission delivery; finish responsive, accessibility, Arabic and PDF verification.
6. Configure staging PostgreSQL/TLS, secure provisioning, shared rate limits, monitoring/backups, release protections and load testing.

Reference implementations: [iCalendar specification](https://www.rfc-editor.org/rfc/rfc5545), [React lazy loading](https://react.dev/reference/react/lazy), [GitHub checkout](https://github.com/actions/checkout), [GitHub Node setup](https://github.com/actions/setup-node). Runtime/source/test evidence above determines status; standards links are not proof of deployment readiness.
