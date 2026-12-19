# GI Clinical Simulator · SynapEd

## Working agreement with Kan

- Work in the local GIClinicalSimulator-Webapp folder opened in VS Code. This is the new clinical simulator frontend. Leave the separate Streamlit project alone.
- Respond in English. Explain significant code decisions briefly. Keep Thai patient dialogue intact. Work with Kan one screen or component at a time. For implementation requests, edit local files directly, test where possible, then report changes and any unverified behavior. For questions and design discussions, answer before making edits.
- Kan controls version history and publication. No GitHub operations, staging, commits, pushes, branch changes, remote sync, deployment or publication unless Kan explicitly requests that particular action. Preserve existing edits. Never reset, reinstall or regenerate the project to start a task.
- Read the current local files first. The history below is a handoff from design and manual coding, not an inventory of verified files. Where code differs, preserve deliberate local changes and flag important differences. The latest instructions from Kan govern. For visual reference, use GI-Clinical-Simulator-UI-Specification.pdf if Kan puts it in the project root. Its tooling, margins, navigation and settings have since changed.
- The roadmap below is context. Only implement the requested step. Keep the UI dependency-free unless Kan asks to change the stack.

## Technical approach

Plain HTML, CSS and JavaScript modules. Use actual page markup and native controls. Prefer small targeted DOM updates. No React, TypeScript, Vite, bundler, CSS framework or Hono needed for the current UI. The existing local fonts require no npm packages. Avoid premature abstractions. Shared static assets live under public/. The eventual private Worker lives outside public/.

From the project root, reuse an existing local server or run

    python3 -m http.server 8000 --bind 127.0.0.1 --directory public

Open http://127.0.0.1:8000/home.html or /attempt.html on that server. Use explicit .html links locally. Clean URLs are a later hosting concern. Check public/css/global.css, the page stylesheet, public/assets/icons.svg and public/js/attempt.js before adding markup. Test in a browser if available. Do not claim to have inspected a browser or run a test you could not run.

## Where we left off

Kan implemented Home, the instructions page, the attempt header and the timed patient briefing by following snippets. Verify what is actually present. The latest fix discussed puts initial dialog focus on the heading with tabindex="-1" and autofocus to avoid an unwanted ring on Start consultation. Preserve accessible keyboard focus on interactive controls. Check for older .input:focus outline rules if working on fields.

**Next planned step · Three-column workspace (originally Phase 4.2.2, after the patient dialog addition).** When requested, build the layout inside the existing .workspace in public/attempt.html, styled in public/css/attempt.css. Reuse the existing two bars, dialog, timers and global components. Avoid replacing the entire page. No new simulation logic or backend for this step.

- Target 1440 × 810 desktop. Start with 20 px outer padding, 16 px gaps, a left rail near 254 px, a flexible center and a right rail near 388 px. At that width this gives the center 726 px. Adapt the widths for smaller windows. Allow scrolling where needed instead of clipping controls. Check at 100%, 110% and 125% zoom if possible.
- Left column has fixed, always expanded Patient Information and Vital Signs panels. Center has History Taking and a full-width disabled Continue to Physical Exam button with arrow, outside and below the panel. Right column has Clinical Records above Notepad, roughly equal height. The two side columns remain in place as clinical stages change.
- For the first layout pass, use the existing .panel, .panel-header, .panel-title, .panel-body, .btn, .btn-primary, .btn-block and .icon styles. Panel shells are sufficient. Fill components in later steps. Use the available viewport below the 50 px app header and 56 px stage bar. Allow the central log and record list to scroll independently while keeping inputs reachable. Use min-width and min-height of zero on grid children when needed.
- Verify that the patient briefing overlays the workspace, the timer starts exactly once on early dismissal or expiry, and the two header rows retain their alignment. Leave the rest of the page unchanged. Next steps after layout are the encounter menu, patient and vital signs panels, records and notes, then the clinical stages.

## Current visual decisions

Professional dark outpatient workstation inspired by the RP30 dashboard. Restrained clinical appearance with a quiet timer and progression. Avoid game rewards, ornamental icons, double borders, oversized vital signs, decorative subtitles or unnecessary animation.

- Reuse existing CSS variables and local fonts. Neutral canvas #0b0b0b, header #080808, panels #111111, border #323232, divider #2c2c2c. Primary text #f5f5f5, body #d8d8d8, muted #a3a3a3, accent #72c5b0. Jade is for primary actions, caret and active stage. Panel titles stay neutral.
- Manrope 500–800 for Latin and numbers, Anuphan 400 for Thai. Natural spacing without added letter-spacing. Body 16 px, Thai dialogue 17 px, panel titles 12 px uppercase 800, app title 20 px 800. Tabular digits for countdown and vitals. Use the existing local fonts.css and preload patterns.
- Header and page edges 20 px, panel gap and internal padding 16 px, radius 9 px, controls 44 px high with 7 px radius. Subtle vertical gradients and thin gray borders. Hover brightens text and edges without scaling. Preserve keyboard focus indicators. Respect system reduced motion. No custom display settings or typing effects.
- Use the local SVG sprite, 20 px icons and currentColor. The approved arrow-right uses M3 12h18M15 6l6 6-6 6. Keep existing optical alignment.

## Pages and navigation

- index.html is reserved for Google-only sign-in with an approved user list later. It may still contain a component test. No live authentication yet.
- home.html has a transparent header with no divider or hamburger. App name on left. Right side has chevron, full uppercase placeholder name, then avatar. Account dropdown contains name, email and Sign out. Close on outside click or Escape. Static centered welcome heading at 34 px / 600. Start simulation and My performance are stacked, 324 px wide. Profile appears only on Home. Use KANDIT KORNMATITSUK as the placeholder profile name, K as the initial, Welcome back, Kandit as the heading, and student@example.org as the placeholder email.
- briefing.html is a separate untimed instructions page with the same seamless header and a subtle left-arrow Home link above the panel. Explain the five stages and duration. Later, prepare the case in the background and enable Begin encounter when ready. This opens attempt.html.
- attempt.html contains the patient dialog, timed encounter, short case debrief and assessment. Switch the latter three in place. No reloads between clinical stages. A future fragment such as #A000123 identifies an attempt. The browser must explicitly send the ID to the API. It is not authorization.
- performance.html will show completed count, overall and stage averages, and newest-first previous attempts without charts. Each row opens a full read-only review directly. review.html with an attempt fragment reuses the assessment view with navigation to its original debrief and back to performance. Do not start another attempt on review.

## Encounter behavior

- App name on left, static hamburger at the far right. Second row has H/N, centered non-clickable ordered stage names with chevrons, and timer. Full-height dividers sit 20 px from the side content. Current stage bold jade without underline. Check completed steps. Keep the center fixed while changing stages.
- In-page native patient dialog over a dimmed, unblurred workspace. Separate 15-second briefing countdown with a thin decreasing jade bar. Show name, demographics, setting, H/N, chief complaint and Thai opening statement. Automatically start at expiry or accept Start consultation early. Both are intended to give the full consultation duration from their respective start times. Preserve deadline correction on delayed browser execution. No carryover. Escape and outside clicks must not bypass the briefing. Current example duration is 15 minutes. Use deadline-based countdown logic.
- Example fictional patient Mali K., 42, female, OPD, H/N 0008714, 162 cm, 58 kg, epigastric pain for one day. Opening statement “ปวดท้องตรงลิ้นปี่ตั้งแต่เมื่อคืนค่ะ”. Compact vital signs panel with HR 82, SpO2 99%, RR 16 above BP 118/76 and temperature 37.1 °C. Muted mint HR and cyan SpO2. Same background and single border as other panels.
- Clinical Records uses connected grayscale folder tabs Hx, PE, DDx, Ix. No overlapping tabs or colored active tab. Use compact paired entries separated by rules, ranked diagnoses and results with units and ranges. Tabs are read-only and do not switch stages. Keep the notepad editable and preserve notes across stages within the attempt.
- Strict sequence. Disable progression until requirements are met and pending results have returned. Confirm irreversible actions inline below the panel. Cancel keeps drafts. Lock submitted entries. Record updates are immediate. Center content may fade in over 200 ms when motion is allowed.
- History uses two-sided chat with Thai support. The opening line does not count toward the minimum of one answered learner question. Physical Exam uses free-text requests, Perform, and numbered findings with local pending status. One returned finding is the proposed initial minimum.
- DDx allows up to three ranked free-text entries with move up, move down and remove icons. No separate reasoning field. Investigations search waits about 350 ms after typing, prevents duplicates and sorts by department. Submit all tests once. Return all results together. Diagnosis asks for one free-text answer. Keep the earlier DDx in the record only.
- Stop the clock on final submission. Show the prepared debrief first, retaining the header. Compare case and learner diagnoses with a short presentation and follow-up. Prepare assessment while reading. Enable View assessment when ready without auto-navigation. Show scored summary, expandable stage feedback with evidence, and one takeaway. Score totals and maxima must come from data. The earlier /100 and /20 examples are placeholders.
- Encounter menu is context-dependent. Return to case, Instructions and Leave case. Confirm leaving inline, with Stay highlighted. A confirmed exit ends the attempt permanently, records abandoned status for later analytics, excludes it from scores and returns Home. Refresh or disconnection is distinct from abandonment.

## Later work and boundaries

Use fictional data only. First make the client work with local fixtures. Then add a replaceable dummy Cloudflare Worker, only when requested. Keep public/js/api.js as the browser request layer. Eventually use Cloudflare Workers, D1, Google OIDC and a direct LLM API. Keep secrets, illness scripts, prompts, unreleased answers, rubrics and authoritative scoring on the server. Enforce ownership, timing, stage locks and validation there. Hidden HTML is visible to users. No real credentials, research data or patient identifiers in client files.

Open research decisions include the final time allowance, timeout behavior, latency compensation, reconnect policy, whether zero investigations are allowed, score weights and data retention. Avoid silently deciding these in UI code.
