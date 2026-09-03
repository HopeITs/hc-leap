# LEAP remediation tracker

Updated 3 September 2026. Baseline: [full audit](<C:/xampp/htdocs/Leap Profile/audit/PROJECT-AUDIT-2026-08-31.md>), plus the reviews recorded in [Third pass](#third-pass-3-september-2026) and [Second pass](#second-pass-2-september-2026) below.

**Application code is in good order; the deployment is still not done.** The third pass found two features that had been built end to end and never worked — visit passes granted nothing, and there was no way to recover an account at all — both the same client/server seam defect as the wizard. Both are closed, and the contract tests that would have caught them now exist. What remains is a deployment that has been designed and never performed.

Three defects of one kind have now been found in this codebase, and it is worth stating
the pattern rather than only the instances. The profile wizard was stuck on its first
section, so no participant could complete a profile at all. Every profile section tab was
inert. And a granted visit pass showed the visitor a page of blank fields. All three
shipped, all three typechecked, and all three sat inside a passing test suite — because
the suite tested each side of the client/server boundary and nothing tested the contract
across it. The render tests added in the second pass caught the first two; the contract
tests added in the third caught the last and exist to catch the next.

The quality gate now runs and passes: 343 tests against a real MariaDB service in CI,
strict TypeScript, both bundle budgets and a clean dependency audit. Every critical and
high finding from all three passes is closed except the deployment itself. What is left is
infrastructure and process: production hosting and TLS actually stood up, a restore drill
performed against real data, monitoring wired to something that wakes a person, MFA,
historical-data review, and real-device responsive and accessibility testing. A finding
marked verified is still not a certification of production hosting, privacy compliance or
exhaustive device compatibility.

## Third pass, 3 September 2026

An independent audit read `server/` and `src/` in full and ran the type checker, the test
suite, the production build, the bundle budgets, the dependency audit and live latency
measurements. It found the server security engineering in good order — no injection, no
IDOR, no CSRF gap, no authorization bypass — and two features that did not work.

Both were the same defect as S24, the wizard stuck on section one: shipped, typechecking,
inside a green suite, and broken at the seam between client and server. That is the
pattern this pass set out to close, not just the two instances of it.

| Finding | Severity | Status | What it was |
|---|---|---|---|
| L01 Visit passes granted nothing | **Critical** | Closed | The privacy model of the whole directory. A table, four endpoints, three modals and a gate component — and `present()` never consulted `visit_passes`. Approving a pass dismissed the gate and rendered the directory allowlist: empty email, address, birth date and national id, zero completion, and no education, work, leadership or reflection sections at all. The participant waited for approval and received a page of blanks. It failed safe — no data leaked, the server was stricter than the browser believed — but the feature had no code path by which it could work. Volunteers had it worse: the browser waved them through as "direct visitors", so they skipped the gate and landed on the blank page with no explanation. |
| L02 No account recovery of any kind | **Critical** | Closed | No reset flow, no recovery mail, no administrator path, no email verification — against a fifteen-character password minimum. The only remedy for a forgotten password was writing a scrypt hash into `accounts` by hand. Across seven cities that is a weekly event, not a rare one. |
| L03 The quality gate was red | High | Closed | `npm run check` includes `npm audit --audit-level=low`, which exited 1 on three moderate advisories (`qs` via `body-parser` via `express`). The command the project defines as its own proof of readiness did not pass, so "verified" had quietly stopped meaning verified — the exact condition S01 was written to eliminate. |
| L04 The directory scanned every profile document | High | Closed | `profiles.data` is a JSON column with no index but the primary key, and the directory reached inside it with `JSON_UNQUOTE(JSON_EXTRACT(...))` three times per request — the group filter, the DISTINCT behind the filter options, and the GROUP BY behind the administration chart. Each was a full scan that deserialised every profile in the table. A page load also ran seven queries, five of them programme-wide aggregates recomputed on every page turn. The answers were always right, which is what made it invisible. |
| L05 No deployment existed | High | Partly closed | No TLS, no reverse proxy, no process supervisor, no monitoring, no scheduled backup — `BACKUP_DIR` was commented out. The application is written to be deployed well and none of it had been exercised. Deployment artefacts and a runbook now exist; **the deployment itself has not been performed**, and this stays open until it has. |
| L07 Charting welded into the dashboard | Medium | Closed | `AdminDashboard` compiled to 415,405 bytes, the largest asset in the build — bigger than the application entry and three times React — at 83% of its own budget with no headroom. |
| L08 The tracker contradicted the code | Medium | Closed | M06 was listed "Open — requires real shared game transport" while chess had been fully server-authoritative for some time; C01 and H10 understated what had landed. The document someone would read to decide whether to ship was wrong in both directions. Corrected below. |
| L09 No layout above 1536 px | Low | Closed | Nine `2xl:` rules in 33,000 lines, and all nine were the same rule — a wider page shell added to close S16. Nothing inside those shells used the width, so on a large display the cards simply stretched. |
| L10 `localhost` cost 200 ms per request in development | Low | Closed | The dev server binds `127.0.0.1` only; an IPv6-preferring client resolves `::1` first, fails and falls back. Measured at 209 ms against 1.8 ms on the same endpoint via `127.0.0.1`. No production impact, but anyone timing the application through `localhost` concludes the server is slow when it is not. |
| L11 Two small correctness defects | Low | Closed | A cancelled or completed event still accepted attendees, so an organiser's list said people were coming to something that was not happening. And the publication route issued its `UPDATE` before confirming the row existed — correct, because the 404 rolled it back, but it locked a row it had not verified. |
| L06 Font payload | Medium | **Open — measured, deferred** | 900,196 bytes across 40 files. Correctly `unicode-range` split, so a browser fetches two or three faces and the per-visitor cost is a fraction of that; the raw total is disk, not download. The real saving is fewer weights per family — Be Vietnam Pro ships weight 300 for a single `font-light` in the whole application, at 47,464 bytes of files. Deferred because regenerating requires `scripts/build-fonts.py` to re-fetch every family, and dropping a weight is a design decision about how the headings read, not a mechanical one. |

### What was actually done

**Visit passes (L01).** `present()` resolves an approved, unexpired pass in SQL and returns
a pass-scoped record. Expiry is evaluated in SQL rather than after the fact, so the
browser's clock never gets a vote. The scope was a product decision, and the one taken is
that a pass is consent to read someone's *leadership story*, not their contact file:
education, training, work and leadership history, biography, quote, philosophy, role model,
spiritual growth, personal identity and ministry open; contact details, national id, birth
data, the closed reflection, the leadership evaluation, performance metrics and assessments
stay shut. It is built as an explicit allowlist, like the directory record beside it,
because the alternative — a full record with a delete list — leaks every field somebody
later forgets to add to that list. The browser's `canUserVisitProfile` was corrected to
match: volunteers hold passes like any other peer.

**Account recovery (L02).** Migration 0005 adds `password_resets`, holding a SHA-256 digest
rather than the token, one live token per account, thirty-minute expiry, single use. An
administrator issues a token for an account in their own city — scoped exactly like
approval, with the programme owner protected — and hands it over out of band. Redeeming it
rehashes the password and destroys every session on the account.

Recovery is administrator-issued rather than emailed on purpose. **No address in this
system has ever been verified**: registration does not confirm one, so a mailed reset link
would travel to an address nobody proved they own, which is a weaker position than having
no reset at all. The administrators here already approve every account by hand and know the
participants, so handing over a token in person or over WhatsApp is stronger identity
evidence than an email round trip — and it works with no mail infrastructure. Nothing in
the token model is coupled to that choice; adding a delivery function later is an addition,
not a schema change.

One bug was found by these tests during the work and is worth recording: the recovery
endpoint initially fell through to the IP-keyed rate-limit bucket, so ten resets from one
shared gateway would have locked out a whole building — the same defect S07 fixed for
sign-in. It now keys on the token's digest.

**Directory scale (L04).** Migration 0006 adds a STORED generated column over the
document's `$.group` with an index on it. Generated rather than application-maintained,
because a column the save path has to remember to update is a column that eventually
disagrees with the document it describes. The programme-wide aggregates are cached per
authorization scope — the key carries the full scope, since these are scoped answers and a
narrower key would serve one administrator another's numbers — and invalidated on every
write that changes a count, so an administrator never sees a tally that disagrees with the
action they just took.

**Deployment (L05).** `deploy/` now holds an nginx TLS configuration, a systemd unit and a
backup timer; `docs/deployment.md` is the runbook. Several values in them are load-bearing
and say so: nginx's upstream keepalive must expire before Node's, or nginx sends requests
down sockets Node has already closed and answers visitors with 502s; proxy buffering is
disabled on the chess SSE path only, or moves arrive in bursts; `APP_TRUST_PROXY` must
equal the real hop count. The runbook also states the sign-in ceiling — roughly seven per
second per instance at the current scrypt parameters — because that is the number to
measure before a cohort arrives, not after.

**The structural fix.** Contract tests that drive the real HTTP API and assert on what a
real user receives. `visit-pass-contract.test.ts` is the model: eight of its ten tests
assert that a pass grants *nothing* in each of the ways it should not — pending, revoked,
expired, directional, on a different profile, held by a volunteer — so the feature cannot
later over-grant while being fixed. Unit tests on either side of the client/server boundary
could not have caught L01, and did not, for as long as it existed.

### Verification at this checkpoint

`npm run check` passes end to end — strict TypeScript clean, **343 tests passing** (251
before this pass), production build, both bundle budgets, and **zero dependency
advisories**. Measured on the same machine as the audit:

| | Before | After |
|---|---|---|
| Tests | 251 | 343 |
| `npm audit` | 3 moderate, exit 1 | 0, exit 0 |
| `AdminDashboard` chunk | 415,405 B | 13,110 B |
| Largest chunk | 415,405 B | 403,404 B |
| Home graph (gzip) | 115,770 B | 116,872 B |
| Group filter | full scan of every document | indexed lookup |
| Aggregates per page turn | 5 | 0 after the first |

The home graph grew by about 1 kB, which is the recovery form and the administrator's
reset panel. That is the cost of the feature and it is worth paying.

**Not done, and not claimed:** the deployment has not been performed, no load test has been
run against real hardware, no restore has been performed against real data, and the
large-display and Arabic RTL work has still only been measured by automated audit rather
than seen on a real screen by a real user.

## Second pass, 2 September 2026

Findings raised and closed after the first tracker was written. Each is covered by tests
that run in CI.

| Finding | Severity | Status | What it was |
|---|---|---|---|
| S01 CI gate never ran | Critical | Closed | `quality.yml` ran `npm test`, which asserts on `TEST_DATABASE_URL`, with no database service configured. The suite had never executed in CI, so every "verified locally" rested on nothing durable. |
| S02 Icon font on the critical path | Critical | Closed | 1,127,988 bytes, preloaded, `font-display: block` — seven times the whole application, hiding every icon until it landed. Subset to 53,560 bytes with ligatures intact and no call site changed. Fonts are now inside the bundle budget. |
| S03 Whole-directory load | Critical | Closed | The client paged the entire roster into memory on boot and would trip the endpoint's own rate limit at scale. Directory now filters, searches, counts and pages in SQL; the client holds one page. |
| S04 Six icons rendered as text | High | Closed | `location_on`, `error_outline`, `grade`, `draft`, `emoji_events` and `card_giftcard` have no ligature in Material Symbols Outlined and were rendering as the literal words, including on the error boundary. The build now refuses an unknown icon name. |
| S05 Session setup never awaited | High | Closed | `database.ts` documented that every query waits for its connection's `STRICT_ALL_TABLES` setup. It never read the map that held it — on XAMPP's non-strict default, silent truncation. |
| S06 Standings were per-browser | High | Closed | Chess games were server-authoritative but the leaderboard lived in `localStorage`, so no two participants saw the same table. Derived from `chess_rooms` now, and independent of which directory page is loaded. |
| S07 Auth limit locked out shared networks | High | Closed | 20 attempts per IP per 15 minutes meant one school or church gateway could be locked out by twenty typos between a whole cohort. Split into a tight per-account limiter and a loose per-host ceiling. |
| S08 Unauthorized write on a GET | High | Closed | `GET /chess/rooms/:id` issued a timeout-forfeit `UPDATE` keyed on the room id alone, before checking the caller was a participant. |
| S09 Photos inside profile documents | High | Closed | Base64 images in `profiles.data` made every directory read a read of every image. Moved to the blob store (migration 0004) with a digest-versioned, cacheable URL. |
| S10 Single-instance state | High | Closed | Rate limits and the chess event stream were process-local. Both now sit behind a `Cluster` interface with optional Redis; single-instance mode is reported at startup instead of assumed. |
| S11 Calendar truncated at 500 | Medium | Closed | Entry 501 existed and was invisible, with nothing to say so. |
| S12 PDF scan missed compressed streams | Medium | Closed | The active-content regex ran over raw text, and every mainstream producer Flate-compresses its object streams. Now inflates and scans them, bounded against decompression bombs. |
| S13 Credential file in the document root | Medium | Closed | `.leap_app_password.txt` sat inside `htdocs` with `.htaccess` as the only barrier. Moved out, and the server refuses to start in production if one reappears. |
| S14 Diagnostics persisted raw context | Medium | Closed | Error logs in `localStorage` carried arbitrary caller-supplied `context`. Redacted, truncated and bounded before writing. |
| S15 Page-scoped answers to roster questions | Medium | Closed | After paging landed, the dashboard chart, role tallies, calendar attendee names, chess standings and the challenge picker all still computed programme-wide answers from one page. The calendar printed raw UUIDs; the chart disagreed with the tiles beside it. |
| S16 No layout above 1280 px | Medium | Closed | Three `xl:` rules and no `2xl:` in 29,000 lines. |
| S17 No SEO, social or no-JS story | Medium | Closed | No description, Open Graph, theme-color or `<noscript>`. |
| S18 Oversized components | Medium | Closed | `AdminApprovalView` 3,072 → 1,777 lines (Pages & Content tab extracted). `ProfileWizard` 2,711 → 1,166 lines, its sixteen sections grouped by subject into three files of 550–640 lines, each declaring only the handlers it uses. Both splits are covered by render tests, and between them they turned up 29 unnamed form controls, all fixed. |
| S24 The profile wizard was stuck on section 1 | **Critical** | Closed | `AnimatePresence mode="wait"` held the incoming section until the outgoing one finished an exit animation that never completed. Pressing Next advanced the header to "Section 2 of 16" while the form below still showed section 1, and "Show All 16 Sections" changed nothing. **No participant could reach sections 2 to 16 to complete their profile** — the core purpose of the application. Present in shipped code; confirmed against the previous commit before any refactoring. |
| S25 Every profile section tab was inert | High | Closed | The same pattern in `ProfileDisplay`: selecting "3. Education" left the previous view on screen. Found by checking whether the wizard's defect appeared anywhere else. |
| S26 The password rule was never stated | Medium | Closed | Registration enforced a fifteen-character minimum on submit and nowhere told anyone about it, so a participant chose a password, was refused, and had to guess. Stated under the field, with the label association and `minLength` it also lacked. |

### Render coverage, and what it is for

Component tests now cover the navigation bar, the leaders roster, the calendar, the
administration suite and its content panel, the profile wizard, the profile view and the
authentication form — 251 tests in total. They are aimed at the faults this codebase has
actually produced rather than at coverage for its own sake:

- Every multi-panel surface is asserted to *change what is on screen* when a tab is
  pressed. That shape was inert twice, in the wizard and the profile view, and both
  looked like they worked.
- Anywhere an id could reach the screen instead of a name, the test fails on the id.
  The calendar is deliberately given an attendee who is absent from the loaded page.
- Anywhere a count could be taken from the loaded page instead of the programme, the
  test supplies six profiles and a summary saying five are pending, and requires five.
- Every control in every covered view must have an accessible name.

The complete new-participant journey was also verified against an empty database in a
real browser: register, reach the wizard, step through sections, save, and read the
value back from the server.
| S23 No component test coverage | High | Closed | Nothing in the project could render a component, which is why the two large-component findings had no safe path. jsdom and Testing Library now run under the existing Node test runner; the suite collects `.tsx`, which it previously did not. |
| S19 Arabic via inline conditionals | Medium | **Closed — won't fix** | Raised on the reasoning that the two languages could drift. On inspection that is backwards: an inline conditional puts both languages on the same line, where a mismatch is visible in review. A key catalogue splits them into two objects edited separately, which is where drift actually happens, and trades readable call sites for opaque keys. The real arguments for a catalogue are a third language and letting a translator work without touching TSX; neither applies here, and the second would call for putting copy in the database beside the site settings rather than in a TypeScript file. Reconsider if a third language is scheduled. |
| S20 Restore never performed | High | Closed | The runbook described backup and restore; neither had been run end to end. Now a drill in CI: seed, dump, drop every table, restore, compare a fingerprint of the actual column values. Both refusal paths (bad checksum, missing confirmation) covered. |
| S21 Mobile navigation ran together | Medium | Closed | `justify-around` with no gap and no wrap: at 320 px the labels touched and the bar read "HomeLeadersLobby". The wordmark also truncated mid-word, rendering as "برنامج AP…" in Arabic. |
| S22 Accessibility defects across every view | Medium | Closed | Two `<h1>` per page, heading levels jumping h1→h3 and h1→h4, nine controls with a placeholder and no label, and four chart graphics focusable with no accessible name. |

### M17, M18 and M19 closed by measurement

The first tracker left responsive layout "In progress" and accessibility and Arabic/RTL
"Open", with nothing measured. All three were measured on 2 September across every view
at 320 px and 375 px, in English and in Arabic RTL, and at 2560 px:

- No view scrolls sideways at 320 px in either language; wide tables sit in their own
  scroll containers; page shells reach 1600 px on a 2560 px display.
- Every view reports exactly one `h1`, no skipped heading levels, no unnamed controls,
  no unlabelled inputs and no images without alt text — in both languages.
- Keyboard focus draws a visible 3 px outline. (An earlier reading suggesting otherwise
  was an artefact of programmatic `.focus()` not matching `:focus-visible`.)

This is automated-audit coverage, not a screen-reader session with an actual user, and
real hardware on a real Syrian mobile connection is still untested. Both remain open as
release work.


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
| C01 Trusted authorization | Verified locally | Closed by the third pass. Visit passes were the last authorization decision still made in the browser; `present()` now resolves them in SQL, with expiry enforced there rather than against the browser clock. Settings, calendar entries, RSVPs and chess are all server-authoritative. Covered by `visit-pass-contract.test.ts` and `visit-policy.test.ts`. |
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
| H10 Acting vs viewed identity | Verified locally | Every mutation now derives its actor from the session on the server. The last gap was the visit pass, where the browser decided who could read a profile; that decision moved to `present()` in the third pass. |
| H11 Development production start | Verified locally | Build/start checks fail closed; production server bundle outside dist. |
| M01 Route behavior | Verified locally | Three utility tests; browser refresh/Back/Forward passed. Later lazy-loading smoke checks remain M11. |
| M02 Arabic/duplicate slugs | Verified locally | New links use immutable unique IDs; ambiguous legacy name links fail safely. |
| M03 Empty collections / seed revival | Verified locally | Explicit empty collections preserved; no default-group revival; empty quote rendering safe. Loader/render tests pass. |
| M04 Calendar export times | Verified locally | Actual zoned times; overnight/all-day, invalid input, escaping and UTF-8 folding tested. |
| M05 Calendar dates / progress | Verified locally | Current-month date/progress controls and synthetic initiative creation/reload at 0% verified. Submitted dates read directly; no fabricated milestones. Browser-local persistence remains H01. |
| M06 Online chess | Verified locally | **Stale entry, corrected in the third pass.** This was closed by the code long before it was closed on paper: games are server-authoritative with `FOR UPDATE` locking, moves validated server-side through chess.js, clocks computed on the server, and positions streamed over SSE with an optional Redis relay between instances. Covered by `chess-lifecycle`, `chess-stream` and `cluster-stream`. |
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
