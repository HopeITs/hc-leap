# LEAP website and dashboard — full project audit

**Audit date:** 31 August 2026  
**Repository:** `C:\xampp\htdocs\Leap Profile`  
**Baseline commit:** `8bd16e9`  
**Scope:** repository, website, profile editor, administrative dashboard, authentication, persistence, calendar, chess modules, local production build, browser behavior and dependency advisories.

## 1. Executive verdict

**This is a substantial interface prototype, not a production-ready multi-user platform. Do not use the current implementation to hold real sensitive participant records.**

The visual presentation is considerably more developed than the underlying application infrastructure. It has a coherent brand, a detailed leadership portfolio, an extensive administration interface and useful program-specific ideas. However, accounts, passwords, permissions, profiles, approvals and most operational records live in the visitor's browser. The Express server supplies the application files and a health endpoint; it does not authenticate users or store their records.

Consequently, a convincing login screen does not establish a security boundary, an administrator's approval is not shared with another person's device, and a success message does not necessarily mean information was saved. These are architectural problems, accompanied by reproducible workflow and data-loss defects.

### Finding counts

| Priority | Finding groups | Interpretation |
|---|---:|---|
| Critical | **3** | Missing trust boundary, exposed credentials and inadequate protection of sensitive records |
| High | **11** | Major functionality, data integrity, security or deployment blockers |
| Medium | **19** | Significant correctness, performance, operations and usability work |
| Low | **3** | Dependency hygiene, document quality and external asset improvements |
| **Total** | **36** | **14 critical/high groups should be addressed before a real-data production pilot** |

These are distinct remediation groups, not 36 individual code edits, 36 independently exploitable vulnerabilities, or a guarantee that no other bugs exist. Related symptoms are grouped together. Priorities reflect the intended use of identifiable participant records; they are audit judgments, not CVSS scores. A deliberately isolated demonstration with synthetic data has a smaller exposure.

### Direct answers to your questions

| Question | Assessment |
|---|---|
| Is it secure? | **No, for production use.** Authorization and credentials are controlled by the browser. Private records are not protected by server-enforced field access. |
| Is it fast? | **Local file serving is fast; real page speed is unproven.** The main JavaScript asset is about 2.20 MB uncompressed, and the tested server did not compress it. |
| Is it scalable? | **Not as a shared application.** There is no central database, transactional API, server pagination or conflict handling. |
| Is it available? | **It ran locally. Production availability is unknown.** No deployed target or operational evidence was supplied. |
| Does it work seamlessly with many users? | **No.** Different browsers hold different accounts, approvals and records. |
| Does it handle much data? | **Poorly suited to it.** Entire collections are serialized synchronously; base64 attachments compete for browser storage. |
| Is it responsive on all screens? | **No.** Several sampled narrow layouts overflow. Wider sampled layouts generally fit. |
| Is it pixel perfect? | **Cannot be certified, and visible defects remain.** No reference design was supplied; mobile clipping, tiny text and inconsistent localization are observable. |
| Is it well built? | **Mixed.** Useful components and typed models exist, but giant components, duplicated state and incomplete persistence undermine maintainability. |
| Is it bulletproof? | **No.** Reproducible access-control, registration, persistence and navigation defects remain. No system should receive an absolute “bulletproof” guarantee. |
| Is it a good concept? | **Yes, potentially.** A bilingual leadership portfolio with mentoring, program administration and events addresses a coherent operational need. |
| Is it innovative or creative? | **Creative in its domain combination and presentation; technical originality is modest.** Most mechanics are conventional forms, dashboards and calendars. Actual AI functionality was not found. |

## 2. What the project actually does

The application is a React single-page interface. `App.tsx` coordinates navigation, the active profile, the logged-in identity, role selection, site settings and visit permissions. A local account manager stores credentials and session objects in `localStorage`. React components read and modify browser-resident records. The server is not involved in those decisions.

```text
Browser
  React UI: home / directory / profiles / wizard / dashboard / calendar / chess
       |
       +-- React state and localStorage
           accounts, passwords, session, roles, profiles, drafts,
           approvals, visits, events, settings, chess results

Express server
  GET /api/health
  Development: Vite middleware
  Production: static dist files + SPA fallback

No shared application database, authenticated business API,
server-side authorization, email delivery or network game service found.
```

| Area | Actual implementation |
|---|---|
| Home/About | Branded content, gallery, program information, external media and links |
| Directory and profiles | Browser-stored leader records; detailed credentials, reflection, assessments and notes |
| Registration/login | Client-side account checks and browser-stored session; two inconsistent registration paths |
| Profile editor | Sixteen sections, local drafts, completion calculations, images and document attachments |
| Administration | Role controls, leader/group management, approvals, charts, settings, awards and local error inspection |
| Visits and invitations | Local records and UI permission decisions; no delivery or shared server authority |
| Calendar/initiatives | Local event management, RSVP controls and downloadable calendar files |
| Chess | Local game and AI, puzzles, seeded results and a same-browser synchronization mechanism; lounge explicitly marked as a test/sandbox |
| Community lobby/resources | “Coming Soon” presentation and mock content; operational community/resource workflows are unfinished |
| Contact/notify forms | Success states without message delivery or durable submission storage |

## 3. Structure and maintainability

The reviewed source comprises **62 files, including 39 TSX files, and approximately 27,514 lines**. Line totals include comments and whitespace.

```text
src/
  App.tsx                 application coordination and manual routing
  components/             pages, forms, modals and administration UI
    chess/                chess interfaces
  utils/                  local auth, storage, permissions and business helpers
  data/                   default settings, owner record and seed data
  context/                language state
  types/ and types.ts     domain types
server.ts                 Express/Vite bootstrap
.github/workflows/        GitLab mirror workflow
public/                   logo asset
```

The broad separation is understandable, but feature ownership is weak. Some of the largest files are `AdminApprovalView.tsx` (~3,058 lines), `ProfileWizard.tsx` (~2,830), `MonthlyCalendarView.tsx` (~1,406), `PrintPreviewModal.tsx` (~1,404) and `ChessGameLounge.tsx` (~1,236). Business rules, form state, permission checks and presentation are interleaved.

The clearest maintenance failures are already visible: account IDs and profile IDs are generated independently, the loader does not preserve the full profile schema, and viewed identity can replace logged-in identity. This is more consequential than file naming or formatting.

**Recommended structure:** organize by feature (`auth`, `profiles`, `admin`, `calendar`, `chess`), separate rendering from domain operations, use one validated schema per stored entity, and centralize authorization in the API. Introduce an established router and explicit server/client boundaries. Split components around responsibilities and data ownership, not an arbitrary line limit.

## 4. Critical findings

### C01 — Authentication and authorization have no trusted enforcement

**Evidence:** `getCurrentSession()` accepts a JSON object containing a profile ID and role without verifying an account, signature or expiry. An isolated probe accepted a fabricated `master_admin` session for a nonexistent account. Administration exposes role-selection controls that change effective permissions. City-scoped helpers allow operations when city arguments are missing; the wizard calls the attendance helper without them.

**Impact:** someone who controls their browser can bypass the application's role restrictions and operate on records available to that browser. This does **not** prove access to another device's data: there is no shared database to attack in this version. It proves the interface cannot enforce the security model it presents.

**Required fix:** establish server-verified identity; enforce role, ownership, approval and city scope on every data read/write; default to denial; remove unrestricted privilege switching from production. Expire/revoke sessions and test unauthorized direct requests independently of UI visibility.

**Source:** [authManager.ts:252](<C:/xampp/htdocs/Leap Profile/src/utils/authManager.ts:252>), [AdminApprovalView.tsx:552](<C:/xampp/htdocs/Leap Profile/src/components/AdminApprovalView.tsx:552>), [roles.ts:317](<C:/xampp/htdocs/Leap Profile/src/utils/roles.ts:317>), [server.ts:13](<C:/xampp/htdocs/Leap Profile/server.ts:13>).

### C02 — Shipped privileged credentials and plaintext passwords

**Evidence:** the default owner credential is embedded in client source. The legacy validator accepts a second fixed administrator credential and accepts the owner password with an incorrect identifier. Registered account passwords are stored as plain strings and compared directly. A separate registration path assigns a fixed default password. Isolated probes confirmed these behaviors; the existing owner login was exercised locally.

**Impact:** the privileged credential is obtainable from distributed code. Anyone who can read the browser account store can read its stored passwords. Password reuse would extend the risk beyond this application.

**Required fix:** remove all client-distributed credentials and legacy bypasses; rotate credentials if used outside the demo; provision administrators through a trusted process; store salted password hashes only on the server or use a managed identity service. Add recovery, verification, abuse controls and administrator MFA appropriate to the deployment. Do not merely hide or obfuscate the existing strings.

**Source:** [ownerAccount.ts:17](<C:/xampp/htdocs/Leap Profile/src/data/ownerAccount.ts:17>), [ownerAccount.ts:34](<C:/xampp/htdocs/Leap Profile/src/data/ownerAccount.ts:34>), [authManager.ts:85](<C:/xampp/htdocs/Leap Profile/src/utils/authManager.ts:85>), [RegistrationPage.tsx:112](<C:/xampp/htdocs/Leap Profile/src/components/RegistrationPage.tsx:112>). Credential values are intentionally omitted from this report.

### C03 — Sensitive and supposedly private records are exposed to the client

**Evidence:** full records include national IDs, addresses, family details, religious/spiritual information, personal reflection and management notes. They are retained in browser storage; hiding a section does not remove its data. Logout removes session/role keys but leaves records, passwords and drafts. A synthetic pending volunteer could view another profile's National ID in the browser. Executive biography generation also draws from reflection fields, requiring a separate disclosure review.

**Impact:** “closed” and “hidden” labels are not a confidentiality guarantee. Shared-device access and a same-origin script compromise could expose sensitive material already stored there. These fields deserve particular care given the program's context. The audit did not establish whether the seeded identity details describe a real person.

**Required fix:** minimize collected identifiers; define field-level access and retention rules; return only permitted fields from the server; separate private assessments from public profiles; avoid durable storage of sensitive records on shared devices. Review consent, export access and deletion procedures with the organization's responsible staff.

**Source:** [storage.ts:131](<C:/xampp/htdocs/Leap Profile/src/utils/storage.ts:131>), [ProfileDisplaySections.tsx:9](<C:/xampp/htdocs/Leap Profile/src/components/ProfileDisplaySections.tsx:9>), [authManager.ts:281](<C:/xampp/htdocs/Leap Profile/src/utils/authManager.ts:281>), [executiveBiography.ts](<C:/xampp/htdocs/Leap Profile/src/utils/executiveBiography.ts>). OWASP advises against keeping sensitive information and session identifiers in local storage: [HTML5 Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html).

## 5. High-priority findings

| ID | Finding, evidence and consequence | Required remediation |
|---|---|---|
| **H01** | **No shared persistence or multi-user workflow.** Profiles, accounts, approvals, events and settings are stored per browser. An administrator on another device cannot receive a signup or publish a shared change through this architecture. [server.ts](<C:/xampp/htdocs/Leap Profile/server.ts>), [App.tsx:207](<C:/xampp/htdocs/Leap Profile/src/App.tsx:207>). | Add a central database, authenticated API, transactions, uniqueness constraints and durable file storage. Verify the complete signup-to-approval flow across two independent browsers. |
| **H02** | **Approval status does not consistently restrict access or updates.** Pending and rejected accounts authenticate; volunteer/trainer visit access ignores approval. Wizard completion sets `Completed`, which dashboard totals treat as approved; Save & Update changes `Draft` to `Approved`. Browser and code probes confirmed the access problem. [visitPermissions.ts:83](<C:/xampp/htdocs/Leap Profile/src/utils/visitPermissions.ts:83>), [ProfileWizard.tsx:424](<C:/xampp/htdocs/Leap Profile/src/components/ProfileWizard.tsx:424>), [ProfileWizard.tsx:925](<C:/xampp/htdocs/Leap Profile/src/components/ProfileWizard.tsx:925>), [AdminDashboard.tsx:34](<C:/xampp/htdocs/Leap Profile/src/components/AdminDashboard.tsx:34>). | Separate account approval, profile completion and publication status. Define permitted transitions and enforce them on the server; pending users may have a restricted onboarding session, not normal access. |
| **H03** | **Signup can leave an account without its profile.** The authentication modal persists the account/session before the profile is committed through “Preview Profile.” Reloading the confirmation screen reproduced an authenticated volunteer with no matching roster profile; fallback UI showed the owner record. [AuthPortalModal.tsx:80](<C:/xampp/htdocs/Leap Profile/src/components/AuthPortalModal.tsx:80>), [AuthPortalModal.tsx:310](<C:/xampp/htdocs/Leap Profile/src/components/AuthPortalModal.tsx:310>). | Create account and initial profile atomically before reporting success. Make interrupted signup resumable; never substitute another person's profile for a missing identity. |
| **H04** | **The other registration path can create mismatched identities and ignore errors.** `RegistrationPage` and `registerNewAccount` each call `Date.now()` for the ID; the account result is ignored. A deterministic probe of the actual submit function produced profile `lead-1001` and account `lead-1002`; a simulated duplicate-registration failure still created a profile. [RegistrationPage.tsx:104](<C:/xampp/htdocs/Leap Profile/src/components/RegistrationPage.tsx:104>), [authManager.ts:127](<C:/xampp/htdocs/Leap Profile/src/utils/authManager.ts:127>). | Use one returned server-generated identity and transaction. Stop on failure. Consolidate both signup flows and distinguish admin-created accounts from the current session. |
| **H05** | **Reload silently discards supported profile fields.** The loader rebuilds an incomplete object. Eleven supplied fields disappeared in the round-trip probe, including assessments, assignment fields, biography, closed reflection and awards. An unassigned group became `G01`; a synthetic profile's completeness changed from 33% to 16%. [storage.ts:131](<C:/xampp/htdocs/Leap Profile/src/utils/storage.ts:131>). | Introduce versioned schema migration and round-trip preservation checks. Preserve intentional empty/unassigned values. Migrate legacy field names explicitly rather than inventing personal details. |
| **H06** | **One malformed record can discard the valid collection.** A stored array with one valid profile and `null` caused collection loading to fall back, restoring zero of the valid test records. The root persistence effect can then overwrite the original stored collection. [storage.ts:209](<C:/xampp/htdocs/Leap Profile/src/utils/storage.ts:209>), [App.tsx:207](<C:/xampp/htdocs/Leap Profile/src/App.tsx:207>). | Validate records individually; quarantine invalid entries; retain the original data for recovery; never automatically overwrite a failed load with seed data. |
| **H07** | **Storage failure can look like success, and attachments amplify the risk.** Account/profile saves swallow write failures; account creation still returned success in the quota-failure probe. PDFs are accepted as base64 without a size limit. Emergency compaction strips portraits; large homepage data images are replaced with an unrelated image. [storage.ts:173](<C:/xampp/htdocs/Leap Profile/src/utils/storage.ts:173>), [storage.ts:12](<C:/xampp/htdocs/Leap Profile/src/utils/storage.ts:12>), [ProfileWizard.tsx:727](<C:/xampp/htdocs/Leap Profile/src/components/ProfileWizard.tsx:727>). | Return explicit persistence results and show failure/retry states. Store files separately with size/type validation, access control and scanning appropriate to uploaded documents. Never silently replace user content. |
| **H08** | **Stale drafts and concurrent browser state can overwrite newer work.** Draft recovery does not compare timestamps despite its comment; unmount writes a draft again after explicit removal. Root state saves whole profile arrays without revision checks or a profile-store subscription. These are code-confirmed overwrite paths, not a measured production incident. [ProfileWizard.tsx:44](<C:/xampp/htdocs/Leap Profile/src/components/ProfileWizard.tsx:44>), [ProfileWizard.tsx:454](<C:/xampp/htdocs/Leap Profile/src/components/ProfileWizard.tsx:454>), [App.tsx:207](<C:/xampp/htdocs/Leap Profile/src/App.tsx:207>). | Version records; use optimistic concurrency and conflict resolution. Compare draft and server revisions, clear committed drafts reliably, and prevent stale unmount writes. |
| **H09** | **Print HTML contains an injection sink.** The profile name is interpolated into an HTML `<title>` after replacing whitespace only, then written into a same-origin, unsandboxed iframe. HTML-significant characters remain unescaped. Source review confirms the sink; no malicious payload was executed. [PrintPreviewModal.tsx:390](<C:/xampp/htdocs/Leap Profile/src/components/PrintPreviewModal.tsx:390>), [PrintPreviewModal.tsx:466](<C:/xampp/htdocs/Leap Profile/src/components/PrintPreviewModal.tsx:466>). | Set document title through a safe DOM/text API; avoid string-built untrusted HTML; isolate print content and add defense-in-depth CSP. Verify names containing HTML metacharacters render literally. |
| **H10** | **Viewed profile and acting identity are confused.** Navbar profile navigation sets `loggedInLeaderId`; calendar RSVP and organizer data use `activeProfile`, which can be a different profile being viewed. RSVP membership is keyed by display name. [App.tsx:514](<C:/xampp/htdocs/Leap Profile/src/App.tsx:514>), [MonthlyCalendarView.tsx:239](<C:/xampp/htdocs/Leap Profile/src/components/MonthlyCalendarView.tsx:239>). | Keep authenticated actor immutable outside login/logout. Track viewed profile separately and use stable user IDs. Derive the acting user from the server session for every operation. |
| **H11** | **The start command can run the development server.** `start` launches the compiled server but does not set production mode; `server.ts` uses Vite unless `NODE_ENV` is exactly `production`. Starting without that variable locally served `/@vite/client` and `/src/main.tsx`. [package.json:9](<C:/xampp/htdocs/Leap Profile/package.json:9>), [server.ts:18](<C:/xampp/htdocs/Leap Profile/server.ts:18>). | Provide an explicit, portable production entrypoint/configuration; fail closed on invalid deployment configuration; ensure development tooling cannot be exposed by an ordinary production start. |

## 6. Medium-priority findings

| ID | Finding and evidence | Required remediation |
|---|---|---|
| **M01** | **Profile navigation is not refresh-stable.** Opening a profile from the directory retained `?tab=leaders`; refresh returned to the directory. Arbitrary query tabs are not validated. Unknown API paths returned the HTML shell with HTTP 200. [App.tsx:235](<C:/xampp/htdocs/Leap Profile/src/App.tsx:235>), [server.ts:31](<C:/xampp/htdocs/Leap Profile/server.ts:31>). | Use canonical routes, validated parameters and explicit API/page not-found handling. Test refresh, Back, Forward and shared links. |
| **M02** | **Arabic and duplicate names produce ambiguous profile URLs.** Latin-only slug filtering produced `.` for two different Arabic names; identical Latin names also collide. [slug.ts](<C:/xampp/htdocs/Leap Profile/src/utils/slug.ts>). | Use an immutable unique ID in the route, optionally alongside a Unicode-safe readable slug. Keep old links valid after renaming. |
| **M03** | **Intentionally empty collections are treated as missing data.** Calendar/initiative loaders require a nonempty array and otherwise restore seed content. Profile/settings loaders have similar fallback behavior. [MonthlyCalendarView.tsx:125](<C:/xampp/htdocs/Leap Profile/src/components/MonthlyCalendarView.tsx:125>), [storage.ts:89](<C:/xampp/htdocs/Leap Profile/src/utils/storage.ts:89>). | Distinguish absent, invalid and valid empty data. Seed only explicitly new installations; test deleting the last item and reloading. |
| **M04** | **Calendar exports have the wrong event time.** All downloaded events use 09:00–12:00 UTC regardless of the event's displayed time. [MonthlyCalendarView.tsx:385](<C:/xampp/htdocs/Leap Profile/src/components/MonthlyCalendarView.tsx:385>). | Store structured start/end/timezone values and generate standards-compliant calendar output with stable event identity. Test import into real calendar clients. |
| **M05** | **Calendar defaults and numeric handling are brittle.** Initial month is fixed to August 2026; date-only defaults use UTC; `Number(progress) || 20` changes a valid 0% to 20%. [MonthlyCalendarView.tsx:121](<C:/xampp/htdocs/Leap Profile/src/components/MonthlyCalendarView.tsx:121>), [MonthlyCalendarView.tsx:321](<C:/xampp/htdocs/Leap Profile/src/components/MonthlyCalendarView.tsx:321>). | Default to the intended local current date; model dates and timezones deliberately; validate numbers without overwriting zero. |
| **M06** | **Chess online play is not implemented as a network service.** Synchronization uses `BroadcastChannel` between same-origin browser contexts; there is no remote move/chat service. The lounge is correctly labeled Test/Sandbox, but it cannot satisfy remote multiplayer expectations. [chessEngine.ts:208](<C:/xampp/htdocs/Leap Profile/src/utils/chessEngine.ts:208>), [ChessGameLounge.tsx:134](<C:/xampp/htdocs/Leap Profile/src/components/chess/ChessGameLounge.tsx:134>). | Keep it explicitly local/demo, or build authenticated rooms with server-authoritative moves, clocks, presence and reconnect behavior. |
| **M07** | **Chess history and lifecycle logic are incorrect.** Recreating the game from FEN loses history: an eight-move repetition probe retained one move and failed threefold-repetition detection. Result recording can use the previous game state. Pending AI callbacks are not cancelled on reset; interval clocks are vulnerable to browser throttling. [ChessGameLounge.tsx:143](<C:/xampp/htdocs/Leap Profile/src/components/chess/ChessGameLounge.tsx:143>), [ChessGameLounge.tsx:267](<C:/xampp/htdocs/Leap Profile/src/components/chess/ChessGameLounge.tsx:267>), [ChessGameLounge.tsx:303](<C:/xampp/htdocs/Leap Profile/src/components/chess/ChessGameLounge.tsx:303>). | Preserve move history and pass the completed game explicitly; cancel stale work; use elapsed-time clocks. Test reset during AI calculation, final moves and repetition draws. |
| **M08** | **Several puzzle definitions do not match their claimed solution.** Puzzle 5's required first move is illegal. Puzzles 3 and 8 finish their supplied sequences without checkmate despite “mate in 2”; puzzle 2's move does not check the king despite its fork description. [chessPuzzles.ts](<C:/xampp/htdocs/Leap Profile/src/utils/chessPuzzles.ts>), [ChessPuzzleSolver.tsx](<C:/xampp/htdocs/Leap Profile/src/components/chess/ChessPuzzleSolver.tsx>). | Validate every position and complete line with the rules engine; ensure declared objectives are met; never mark an invalid response as solved. |
| **M09** | **Leaderboard statistics include fabricated achievements.** Baseline ratings, wins, losses and recent-play dates are derived from profile-name hashes, and results are seeded. These are not observed games. [chessLeaderboard.ts:95](<C:/xampp/htdocs/Leap Profile/src/utils/chessLeaderboard.ts:95>). | Separate demo data from real records visibly and structurally. Production statistics must derive from verified events; new participants should not inherit invented wins. |
| **M10** | **Contact, notification and suggestion forms report success without submitting anything.** Handlers only update React state and timers; no persistence or delivery occurs. Resource/community pages are explicitly upcoming, but their successful submission promises are misleading. [ContactUsModal.tsx:41](<C:/xampp/htdocs/Leap Profile/src/components/ContactUsModal.tsx:41>), [ResourceLibraryView.tsx:18](<C:/xampp/htdocs/Leap Profile/src/components/ResourceLibraryView.tsx:18>), [LeadersLobbyView.tsx:18](<C:/xampp/htdocs/Leap Profile/src/components/LeadersLobbyView.tsx:18>). | Connect forms to a validated, monitored delivery/storage service or disable them with an accurate explanation. Show success only after acknowledged receipt. |
| **M11** | **The initial JavaScript bundle is unnecessarily large.** Public, administration, chess and export modules are imported eagerly. The main bundle is 2,198,009 bytes and triggers Vite's large-chunk warning. [App.tsx:1](<C:/xampp/htdocs/Leap Profile/src/App.tsx:1>), [PrintPreviewModal.tsx:1](<C:/xampp/htdocs/Leap Profile/src/components/PrintPreviewModal.tsx:1>). | Lazy-load routes and heavy export/chess/chart features; establish a bundle budget and measure mobile Web Vitals after splitting. |
| **M12** | **The tested server does not compress or durably cache hashed assets.** The JavaScript response had no `Content-Encoding` despite compression being requested and used `Cache-Control: public, max-age=0`. [server.ts:30](<C:/xampp/htdocs/Leap Profile/server.ts:30>), [HTTP evidence](<C:/xampp/htdocs/Leap Profile/audit/verification-results.json>). | Configure Brotli/gzip and long immutable caching for fingerprinted assets, while allowing HTML updates. Recheck the deployed reverse proxy/CDN; it could alter these results. |
| **M13** | **Deployment hardening is absent from the application server.** Local responses lack CSP, framing protection and other security headers. Server bundle and source map are served publicly because they share the static `dist` directory; both returned HTTP 200. No server secret was found in those files during this review. [server.ts](<C:/xampp/htdocs/Leap Profile/server.ts>). | Separate public and server build output; deny internal artifacts; configure a tested CSP, appropriate response headers and TLS at the actual serving layer. Verify HTTPS before enabling HSTS. |
| **M14** | **No evidenced production reliability or recovery system.** Repository inspection found no application backup/restore, centralized monitoring, alerting or deployment health gates. Error tracking is browser-local, capped at 80 entries, and filters some connection failures. Health only confirms the process responds. [errorTracker.ts:32](<C:/xampp/htdocs/Leap Profile/src/utils/errorTracker.ts:32>), [errorTracker.ts:70](<C:/xampp/htdocs/Leap Profile/src/utils/errorTracker.ts:70>), [server.ts:13](<C:/xampp/htdocs/Leap Profile/server.ts:13>). | Define uptime/recovery objectives, external monitoring, redacted centralized errors, readiness checks, backups and a tested restore/rollback runbook. Infrastructure outside this repository was not assessed. |
| **M15** | **There is no meaningful regression gate.** No existing automated test suite was found. The command called `lint` only runs TypeScript; strict mode is off. The existing GitHub workflow force-mirrors `main` to GitLab without build, test or security gates. Enabling strict checking exposed three diagnostics. [package.json](<C:/xampp/htdocs/Leap Profile/package.json>), [tsconfig.json](<C:/xampp/htdocs/Leap Profile/tsconfig.json>), [gitlab-sync.yml](<C:/xampp/htdocs/Leap Profile/.github/workflows/gitlab-sync.yml>). | Add targeted integration/security regression tests and CI gates, then adopt strict typing and an actual linter. Protect production/mirror branches as appropriate to the intended workflow. |
| **M16** | **State and schema ownership are too fragmented.** Large components combine unrelated responsibilities; auth/profile/session state is duplicated; ad hoc parsing and casts bypass meaningful validation. This has already produced identity and persistence defects. [App.tsx](<C:/xampp/htdocs/Leap Profile/src/App.tsx>), [AdminApprovalView.tsx](<C:/xampp/htdocs/Leap Profile/src/components/AdminApprovalView.tsx>), [ProfileWizard.tsx](<C:/xampp/htdocs/Leap Profile/src/components/ProfileWizard.tsx>). | Establish domain services and validated schemas, feature boundaries and one identity model. Document setup, architecture and deployment; pin the supported runtime/package manager and make scripts portable. |
| **M17** | **Small-screen layouts overflow.** Calendar content exceeds the page width at 300, 320 and 375px. The profile and dashboard overflow at 300px. Narrow navigation and dense controls also need visual refinement. [browser evidence](<C:/xampp/htdocs/Leap Profile/audit/browser-checks.json>), [calendar screenshot](<C:/xampp/htdocs/Leap Profile/audit/calendar-mobile.jpg>). | Remove fixed/minimum widths from page-level controls, allow wrapping and confine necessary table/grid scrolling. Retest both directions, zoom and touch targets. |
| **M18** | **Accessibility is incomplete.** Examples include unassociated form labels, clickable non-button containers, icon-glyph accessible names, missing dialog focus semantics and tiny low-contrast text. Reduced-motion behavior is not implemented consistently. Measured palette combinations include 3.54:1 and 2.92:1 against white for colors used in small text. [Navbar.tsx](<C:/xampp/htdocs/Leap Profile/src/components/Navbar.tsx>), [AuthPortalModal.tsx](<C:/xampp/htdocs/Leap Profile/src/components/AuthPortalModal.tsx>), [AdminDashboard.tsx:110](<C:/xampp/htdocs/Leap Profile/src/components/AdminDashboard.tsx:110>). | Audit keyboard-only and screen-reader workflows; associate labels, use semantic controls, trap/restore modal focus, improve contrast and support reduced motion. This was a targeted review, not a formal WCAG certification. |
| **M19** | **Arabic/RTL support is incomplete and custom content diverges.** Arabic mode leaves substantial dashboard/profile text in English. Homepage Arabic welcome text is hardcoded while English uses editable settings. [LandingHomePage.tsx:41](<C:/xampp/htdocs/Leap Profile/src/components/LandingHomePage.tsx:41>), [Arabic dashboard screenshot](<C:/xampp/htdocs/Leap Profile/audit/dashboard-ar-desktop.jpg>). | Centralize translations, model localized editable content, use logical layout properties and test every workflow in Arabic and English. |

WCAG requires adequate text contrast and reflow, with specific exceptions for content such as genuinely two-dimensional tables. A contained scrolling dashboard table was **not** counted as page overflow. Reference: [WCAG 2.2](https://www.w3.org/TR/WCAG22/), [Understanding Reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html).

## 7. Low-priority findings

| ID | Finding and evidence | Required remediation |
|---|---|---|
| **L01** | **One known transitive dependency advisory matched the lockfile.** Installed `nanoid` 3.3.17, through PostCSS, matches GHSA-2v37-7h3g-55p8: certain custom generators can loop indefinitely with size zero. The upstream advisory is marked High, but no application call to the affected API or reachable production attack path was found. Project priority is therefore lower than the upstream package severity. [advisory evidence](<C:/xampp/htdocs/Leap Profile/audit/dependency-advisories.json>). | Update the relevant dependency chain to a compatible patched version, rebuild and rescan. The advisory lists 3.3.18 / 5.1.6 as fixes for the affected version lines: [GitHub advisory](https://github.com/advisories/GHSA-2v37-7h3g-55p8). |
| **L02** | **Official PDF output has fidelity/accessibility limitations.** Export rasterizes content; pagination uses estimates inside fixed-height pages, risking clipping for long content and losing searchable text. A three-page preview rendered and the export action returned to idle without a console error, but the resulting file was not independently inspected. [PrintPreviewModal.tsx:170](<C:/xampp/htdocs/Leap Profile/src/components/PrintPreviewModal.tsx:170>), [PrintPreviewModal.tsx:297](<C:/xampp/htdocs/Leap Profile/src/components/PrintPreviewModal.tsx:297>). | Validate long English/Arabic records, page boundaries, fonts and exports without external images. Prefer accessible, selectable-text document generation for an official record. |
| **L03** | **Third-party visual dependencies add fragility and avoidable weight.** Fonts, symbol fonts, Unsplash images and an embedded video depend on external services. Some packages are unused by application source, including the AI SDK; their presence does not establish an AI feature. [index.html](<C:/xampp/htdocs/Leap Profile/index.html>), [AboutUsView.tsx](<C:/xampp/htdocs/Leap Profile/src/components/AboutUsView.tsx>), [package.json](<C:/xampp/htdocs/Leap Profile/package.json>). | Reduce font families, provide resilient fallbacks, optimize/lazy-load media and self-host approved assets where appropriate. Remove unused packages after checking the intended roadmap. |

## 8. Performance, latency and scale — measured results

### Build and static payload

| Check | Result |
|---|---|
| TypeScript with current project settings | **Pass**, including final verification after adding audit probes |
| Additional strict TypeScript check | **3 diagnostics**: optional visit-duration callback mismatch and two optional owner fields assigned to required strings |
| Vite production build | **Pass**, approximately 5.94 seconds, 1,324 transformed modules; large-chunk warning |
| Server bundle build | **Pass** |
| Main JS asset | **2,198,009 bytes**; **592,368 bytes** when gzip-compressed separately for comparison |
| Main CSS | **115,337 bytes**; **17,672 bytes** gzip comparison |
| Smaller emitted JS chunks | 159,715 and 28,930 bytes uncompressed |
| Actual local main-JS response | Uncompressed; no long-lived immutable caching |

The gzip figures describe calculated compressed sizes, **not** the observed transfer encoding. Fast local server responses do not establish fast first render, responsive interactions, or good mobile performance.

### Local HTTP observations

Tests used the production-mode server at localhost, synthetic requests and no external load. Durations include receiving the response in Node; they are not browser navigation timing, user-perceived page load or an internet latency measurement.

| Endpoint | Sequential samples | Median | p95 |
|---|---:|---:|---:|
| `/api/health` | 30 | 0.72 ms | 1.07 ms |
| `/` — HTML shell only | 30 | 0.97 ms | 1.50 ms |

| Bounded check | Requests / concurrency | Request p50 | Request p95 | Non-200 responses |
|---|---|---:|---:|---:|
| Health endpoint | 100 / 10 | 6.36 ms | 34.85 ms | 0 |
| HTML shell | 100 / 10 | 6.09 ms | 6.98 ms | 0 |

**These short checks do not demonstrate capacity for 100 users, sustained traffic, real database activity or concurrent editing.** There is no business API to load-test yet. No legitimate maximum concurrent-user figure can be assigned from this implementation.

### Data growth probe

Synthetic, relatively small profile records, without attachments:

| Records | Serialized UTF-8 size | Node serialization duration |
|---:|---:|---:|
| 100 | 216,291 bytes | 0.59 ms |
| 1,000 | 2,163,891 bytes | 4.27 ms |
| 10,000 | 21,648,891 bytes | 40.31 ms |

This measures serialized size and desktop Node processing only. It is **not** a browser quota determination, a supported capacity claim, or a rendering benchmark. Browser storage accounting varies, and real attachments can dominate the dataset. The code repeatedly scans full lists and serializes whole collections; there is no server pagination or database indexing to discuss.

After the architecture is corrected, measure real mobile sessions and a representative dataset. Suggested acceptance targets include LCP ≤2.5s, INP ≤200ms and CLS ≤0.1 at the 75th percentile, following [Core Web Vitals guidance](https://web.dev/articles/vitals). Those metrics were **not measured** in this audit.

## 9. Responsive and visual assessment

Measured widths refer to the viewport; the usable document width was slightly smaller because of the browser scrollbar. “Fits” means no document-level horizontal overflow, not that every element is pixel-perfect or accessible.

| Surface | 300px | 320px | 375px | Tablet and desktop samples |
|---|---|---|---|---|
| Home | Fits | Fits | Fits | Fits at 768, 1024, 1280, 1440, 1920, 2560 and 3840px |
| Profile | **327px content / 294px usable** | Not measured | Fits | Fits at 768, 1280, 1920 and 3840px |
| Dashboard | **329px content / 294px usable** | Fits | Fits | Fits at 768, 1024, 1280, 1440, 1920, 2560 and 3840px |
| Calendar | **374px content / 294px usable** | **374 / 314px** | **374 / 370px** | Fits at 768, 1024, 1280, 1920 and 3840px |

The calendar's mobile controls visibly clip. The wizard and print preview were inspected on desktop; their complete responsive/modal-state matrices were not tested. These samples are browser viewport simulations, not physical-device certification.

**What works visually:** the navy/teal palette, typography hierarchy, card language and profile presentation are coherent. The program's identity is recognizable, and many controls provide clear visible feedback.

**What needs design work:** dense dashboard screens; repeated small uppercase labels; some 8–10px text; inconsistent Arabic coverage; narrow navigation; modal accessibility; and excessive visual competition between awards, charts, badges and core actions. A 0% completion display for roles excluded from scoring should also be communicated as “not applicable” rather than suggesting an empty record.

No Figma file, spacing specification or approved visual baseline was provided. Therefore “pixel perfect against the intended design” cannot be verified. No Safari/iOS/Android matrix, screen-reader audit, 200–400% zoom matrix or physical 4K display testing was performed.

## 10. Product concept, creativity and completeness

**The concept is worth developing.** Structured leadership history, personal development, mentor assessment, group administration and events fit together. Arabic/English support is relevant to the audience, and the portfolio export can be useful for program administration.

The strongest differentiator would be trustworthy longitudinal development: clear goals, evidence of progress, mentor feedback and appropriate privacy. These should take precedence over adding more decorative dashboards or optional games. Chess may support community engagement, but its test module should not delay identity, privacy, data reliability and approval work.

There is no evidence of an implemented AI service: the executive biography is template-driven and the AI SDK is unused in application source. No market research was conducted, so uniqueness or competitive advantage cannot be asserted.

The resource library and community lobby are intentionally labeled as upcoming. They should not be described as completed platform capabilities. Similarly, default owner biographical details, seeded initiatives and synthetic chess results must be clearly separated from real program data.

The mandatory login overlay also blocks unauthenticated access to the otherwise public-looking home/about experience. That may be appropriate for a private portal; if public outreach is intended, allow a genuine guest route. Public discoverability would then need a separate SEO/content review: metadata and stable public URLs are currently limited.

## 11. Remediation order and release gates

### Stage 1 — Protect people and establish trusted identity

Address **C01–C03, H01, H02, H09 and H10** first. Keep production intake of sensitive information disabled until this is complete. Retain demo access only with clearly synthetic data. Build a minimal shared backend with explicit authentication, authorization, private-field policies and an audit trail.

**Acceptance:** unapproved users cannot read protected records; city administrators cannot affect another scope; users cannot select their own privileges; no passwords or unauthorized private notes reach the browser; logout/session revocation behaves as specified; malicious-looking names print as literal text.

### Stage 2 — Make the principal workflows reliable

Address **H03–H08**, then routes, slugs, empty collections and calendar correctness. Preserve recoverable data before introducing schema migrations. Use one account/profile creation transaction and stable IDs. Replace full browser-store writes with validated operations and revision checks.

**Acceptance:** signup survives refresh; account and profile IDs always match; duplicates fail without partial records; two devices see consistent approved data; save failures cannot display success; every supported field survives save/reload; invalid records are quarantined; stale edits produce a conflict instead of silent data loss.

### Stage 3 — Build and verify a production delivery path

Address **H11, M11–M16 and L01**. Separate server/public artifacts, split heavy bundles, configure compression/caching/headers, and add targeted CI checks. Establish monitoring, backup restoration and rollback before increasing traffic.

**Acceptance:** ordinary production startup cannot load Vite development middleware; internal build files are inaccessible; representative mobile performance is measured; backups are restored successfully; a representative API workload meets agreed latency/error objectives without losing or mixing records.

### Stage 4 — Complete and polish the experience

Address responsive layout, accessibility, localization, honest submission feedback and document fidelity. Finish optional community/chess features only after the core program workflow is dependable; otherwise keep them explicitly disabled or in demo mode.

**Acceptance:** English and Arabic journeys pass keyboard and narrow-screen checks; calendar imports preserve event times; delivered contact messages are acknowledged accurately; official PDFs handle long bilingual records; published statistics derive from actual activity.

**Effort:** this is a phased engineering project, not a small patch session. The backend and identity work dominate. A responsible calendar or cost estimate requires agreed role/privacy rules, deployment targets, data migration needs, integration choices and feature scope. The 36 finding groups can each generate multiple implementation tasks and regression checks.

## 12. Audit method, evidence and limits

Performed:

- Mapped source structure, dependencies, configuration, domain models and cross-feature data flows.
- Reviewed authentication, role/scope checks, sensitive fields, storage, registration, profile editing, administration, calendar, chess, exports and public forms.
- Installed the locked dependencies with lifecycle scripts disabled; built the client and server; ran the current TypeScript check and a stricter comparison.
- Exercised localhost pages in the in-app browser, including owner login, signup confirmation/reload, pending volunteer access, navigation, dashboard, calendar, profile wizard and print preview.
- Ran isolated synthetic probes for forged sessions, credentials, approval handling, failed persistence, field preservation, malformed records, slugs, registration ID divergence, chess history and puzzle legality.
- Ran bounded local HTTP checks, measured emitted asset sizes, and queried the npm advisory endpoint for 348 lockfile package names. The Bun audit command was blocked by a local file-access error; the registry query supplied the advisory evidence instead.

**No application source was modified.** Audit artifacts were added under `audit/`; dependency/build outputs were generated locally. Synthetic browser signup data and ordinary UI draft state were created only against the local audit server. No external messages were sent, no live production data was deliberately altered, and no destructive or public load test was run.

Not established: public hosting uptime, DNS/TLS configuration, CDN/WAF behavior, production backups, real-user Web Vitals, real concurrent-user capacity, legal compliance, external account configuration, or exhaustive browser/device compatibility. Absence from the repository is not proof that an external hosting service lacks a control. No production URL was supplied; outbound links were not treated as authorization to audit those sites.

Evidence files:

- [Isolated probe source](<C:/xampp/htdocs/Leap Profile/audit/verify.ts>)
- [Primary verification results, HTTP headers, payload sizes and latency](<C:/xampp/htdocs/Leap Profile/audit/verification-results.json>)
- [Additional registration, chess, contrast and bounded-load probes](<C:/xampp/htdocs/Leap Profile/audit/additional-probes.mjs>)
- [Additional probe results](<C:/xampp/htdocs/Leap Profile/audit/additional-results.json>)
- [Browser checks and sampled width measurements](<C:/xampp/htdocs/Leap Profile/audit/browser-checks.json>)
- [Dependency advisory response](<C:/xampp/htdocs/Leap Profile/audit/dependency-advisories.json>)
- [Calendar mobile screenshot](<C:/xampp/htdocs/Leap Profile/audit/calendar-mobile.jpg>)
- [Arabic dashboard screenshot](<C:/xampp/htdocs/Leap Profile/audit/dashboard-ar-desktop.jpg>)

**Release recommendation: do not launch the current implementation as a secure shared records platform. Preserve the useful interface work, replace the trust and persistence foundations, fix the reproducible data/workflow defects, then validate the complete system against explicit release gates.**
