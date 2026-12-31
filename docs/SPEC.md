# Fancytube — Product & Technical Specification

Version: 0.1 (Milestone 1 baseline)  
Status: Living document — updated as milestones land.

## 1. Vision

Fancytube is a desktop media hub for Windows that combines four jobs in one polished app:

1. **Discover** video and music by searching or browsing the web in an embedded browser.
2. **Download** chosen video/audio formats with subtitles, artwork and tags — reliably.
3. **Organize and play** downloaded media in a built-in library and player.
4. **Protect** private media in an encrypted, PIN-locked vault.

It is designed like a first-class desktop product rather than a thin wrapper: consistent design system, complete keyboard support, dark/light themes, English/Arabic RTL, automatic updates and honest error states.

## 2. Architecture overview

```text
┌───────────────────────────── Electron main process ─────────────────────────────┐
│ App lifecycle · Windows · JSON state store · yt-dlp/ffmpeg orchestration        │
│ Embedded site views (WebContentsView) · Adblocker · Updater · Vault crypto       │
└───────────────▲────────────────────────────────────────────────────────────────┘
                │ typed, context-isolated IPC (window.fancytube)
┌───────────────┴────────────────────────────────────────────────────────────────┐
│ Preload bridge                                                                   │
└───────────────▲────────────────────────────────────────────────────────────────┘
                │
┌───────────────┴────────────────────────────────────────────────────────────────┐
│ Renderer — React 19 + TypeScript + Zustand + i18next                             │
│ Welcome · Shell · Home/Search · Embedded views host · Downloads · Player         │
│ Vault · Plugins · Settings                                                       │
└────────────────────────────────────────────────────────────────────────────────┘
```

- `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`.
- The renderer never spawns processes, touches the file system, or reads cookies directly.
- All privileged operations are narrow, validated IPC handlers in main.
- Shared types and pure helpers live in `src/shared` and are used by both sides.

### Proposed data locations

| Data                                         | Location                                                                                             |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| App settings + onboarding flag               | `app.getPath('userData')/state.json`                                                                 |
| Download history / job store (M3)            | SQLite in `userData`                                                                                 |
| Vault encrypted blobs + encrypted index (M5) | `userData/vault`                                                                                     |
| Plugins (M6)                                 | `userData/plugins`                                                                                   |
| Logs                                         | `userData/logs`                                                                                      |
| Runtime tools                                | bundled under `resources/tools/bin` in packaged builds; `resources/tools/bin` locally in development |

## 3. Design system

- **Personality:** dark, cinematic, calm; vivid but disciplined brand accents.
- **Brand lockup:** "Fancy" in italic serif brand red, the 3D play-mark icon, "tube" in bold sans in primary text colour. The lockup is always LTR.
- **Palette:** near-black charcoal layers, red/coral primary (`#ff4458`), orange-to-magenta gradient accents, warm yellow secondary highlight, green for success, soft red for errors.
- **Light theme:** warm off-white surfaces, deep navy text, darker crimson for contrast. Not an automatic inversion — tuned tokens.
- **Type:** Inter Variable (Latin UI), Cairo Variable (Arabic UI), Playfair Display Variable italic (Fancy wordmark).
- **Spacing/radius:** 4px base; surfaces 12–24px radius; pill/round buttons for primary navigation.
- **Motion:** 150–240ms easing for UI; welcome sequence is the only long-form animation and is always skippable. Respect `prefers-reduced-motion`.
- **Icons:** supplied colourful 3D icons for Home, Play, Downloads, Plugins, Settings, Theme; Lucide line icons for utility actions.

### Window chrome

- Frameless window; custom 48px title bar.
- Left: brand lockup. Right: minimise, maximise/restore, close (46×48px hit areas; close is red on hover).
- Title bar is draggable except interactive controls.
- Minimum window: 1100×720. Default: 1360×860.

## 4. Screen specifications

### 4.1 First-run Welcome (one time)

- Shown only while `onboardingComplete` is false. Window controls remain available.
- Full sequence, one phrase at a time, each typed letter-by-letter:
  1. "Tired of searching for audio & video downloader apps?"
  2. "Today, forget all those apps."
  3. "Let me introduce myself."
  4. "I'm your" followed by three stacked words rising bottom-up: `fan`, `cy`, `tube`.
- Stack and previous phrases disappear; the full brand lockup appears large in the centre.
- **Let's go** button appears with the final brand. Clicking it persists `onboardingComplete = true` and reveals the app shell.
- A subtle **Skip** control jumps straight to the final brand; reduced-motion users start there.
- Closing the window before finishing keeps onboarding pending for the next launch.

### 4.2 Shell and navigation

- Left sidebar (96px): Home at top; Play, Downloads, Plugins, Settings in the middle; Theme at bottom.
- Active section has a soft brand-tinted pill behind the icon and a bright label.
- Home always returns to the main Home view. Theme opens a popover with **Dark** and **Light**; choosing updates and persists immediately.
- Top tabs **Search / YouTube / Music** appear only in the Home area. Active tab is larger and full opacity; inactive tabs are smaller and dimmer.
- In Arabic, sidebar/content mirror to the right and text aligns right; the brand lockup and media controls keep their natural LTR orientation.

### 4.3 Home → Search

- Centre: large brand lockup above a 64px rounded search field with a brand-red circular search button and a clear (×) action when text exists.
- Empty submit shows the hint inside the field area: **"Please type here what you want to search for"** and a gentle shake.
- Input containing a URL → open the built-in browser at that URL (M2).
- Any other text → default search (All) (M2).
- Once embedded views exist they are hosted below the tabs in the main area; tabs switch between native Search and embedded YouTube/Music views.

### 4.4 Search results and embedded sites

- Tabs: All, Google, TikTok, Facebook, Instagram, Playlists, Channels.
- **All:** native mixed cards from YouTube + YouTube Music (no duplicate videos).
- **YouTube / Music / Playlists / Channels:** native card grids fed through provider adapters; filter only result type where applicable.
- **Google / TikTok / Facebook / Instagram:** real site in an isolated `WebContentsView` with persistent session partition, navigable URLs, the built-in adblocker, and an injected download affordance beside supported videos.
- **YouTube / Music main tabs:** official sites embedded; download button injected automatically beside videos.
- Provider adapters and DOM injection selectors are isolated per site so one site change does not break the others. They are updated via extractor/plugin updates.
- Login sessions are per-user and local. No password collection, no cookie upload, no bypass of access controls.

### 4.5 Download popup

- Stays open until **Download** or **Cancel** is pressed; clicking elsewhere does not dismiss it.
- Fields:
  - **Audio & video** — only Audio / Video (labelled "Video + audio" and "Audio only" in final copy).
  - **Format** — options valid for the chosen type.
  - **Quality** — genuinely available qualities for that type + format.
  - **Video details** — artwork, title, duration, estimated size, updating live as choices change.
  - **Download path** — text field + Browse.
  - **Subtitle/CC** — opens a multi-select panel with manual subtitle tracks and auto-translate target languages; each selection shows a toast "Subtitle/CC option saved" that auto-dismisses after 5 seconds.
  - **Download** (primary), **Cancel** (ghost).
- Last used type/format/quality/path/subtitle choices are remembered across sessions.
- Primary CTA starts a job and closes the popup; soft validation appears inline for unavailable combinations.

### 4.6 Downloads page

- Top tabs: **In progress** and **Downloaded**.
- Each card: artwork, title, duration, format, size, a music or video type icon, and contextual actions.
- In-progress: progress bar, speed, ETA, pause/resume/cancel/retry. Failed jobs show a clear, actionable message.
- Downloaded: click card → play in Fancytube Player; actions: open folder, delete history / delete file (confirmed).
- Empty states are friendly and explain how to start a download.

### 4.7 Fancytube Player

- Opens from Play sidebar or by clicking a downloaded item.
- Library view lists all downloaded media as cards with artwork, title, duration, format, size and type icon.
- Video: large stage with play/pause, seek with preview time, volume/mute, speed, fullscreen, picture-in-picture, subtitle selection, queue.
- Audio: large artwork, title/artist, transport controls, seek, volume, speed, queue, shuffle/repeat.
- Resume last position, keyboard shortcuts, remembered playback speed/volume.
- Downloaded audio and video only in 1.0. Vault media plays inside the vault unlock session.

### 4.8 Settings

Two-pane layout: 250px section nav + content pane; selected nav item gets outline, subtle fill and chevron.

| Section                | Contents                                                                                                                                                    |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Download settings      | Download path + Browse; Max download tasks (1–16, default 4); Download speed limit (Unlimited, 50, 20, 10, 5, 2, 1 MB/s).                                   |
| Notifications settings | Download progress (default on, milestone/throttled notifications); Download completed (default off); descriptive sublabels.                                 |
| Theme                  | Use system setting / Dark / Light with check badges; applies immediately.                                                                                   |
| Vault                  | Vault entry screen with Video/Music tabs, Show files, Choose files and Lock; setup/change-PIN flows.                                                        |
| Language               | English / Arabic with check badges; applies immediately and switches all copy and direction.                                                                |
| About                  | App details (name + version), GitHub link (opens browser), update status + current version, Automatically check for update toggle, Check for update button. |

### 4.9 Vault

- Locked state shows no file names, thumbnails or counts until PIN verification.
- Setup (first use): Create PIN (6 digits) → Retype PIN → Recovery question (choose from six questions) + answer, or Skip with explicit unrecoverable warning.
- Unlock keypad: 1–9, 0, backspace, Next/Confirm; wrong PIN shows "Wrong PIN. Try again." with throttling after repeated failures.
- After setup: button becomes Change PIN; it first verifies the current PIN, then restarts the creation flow.
- Show files: unlock prompt → encrypted index shown in Video/Music tabs. Choose files copies supported audio/video into the vault, originals untouched. Export (explicit action only) writes a decrypted copy to a chosen folder. Remove deletes the encrypted blob.
- Lock on manual click, app exit, and 5 minutes idle; changing PIN rewraps the master key only.
- Cryptography: random 256-bit master key; per-file/chunk AES-256-GCM with unique nonces; Argon2id for PIN/recovery key derivation; random salts; wrapped master key stored in vault metadata. Chunked layout enables seeking and streaming decryption without leaving decrypted temp files in Downloads.

### 4.10 Plugins & Adblocker

- Plugins page: header, left list with **Adblocker** and **Installed plugins**, right content pane.
- Adblocker: on/off (default on), filter lists (EasyList, EasyPrivacy, uBlock-style annoyances; selectable + auto-update), custom filter rules, allowlist domains, update now, last-updated timestamp. Applies to every embedded web view.
- Installed plugins: list, enable/disable, remove, install from file, install from URL, view permissions; permission prompts on install.
- Plugin packages: manifest (id, name, version, type, permissions, network domains) + sandboxed code; types `extractor` and `filter-list`. Runs in an isolated process with no Node/Electron API; host exposes only declared capabilities.
- Docs + starter template shipped in repo (`docs/PLUGINS.md`, `plugins/template` in M6).

### 4.11 About & updates

- Version is read from `app.getVersion()`.
- Update check queries the repo's latest GitHub Release in main; compares semver. States: up to date, update available (with release link), no releases published, error. Auto-check silent at startup when enabled; manual check shows loading + result.
- Update download/install flow is user-prompted and added in M7 using electron-updater.

## 5. Download engine

- Runtime tools: `yt-dlp.exe`, `ffmpeg.exe`, `ffprobe.exe`, `deno.exe`. `ffplay.exe` is not shipped. Tools live in `resources/tools/bin`, git-ignored; fetched via `scripts/fetch-tools.mjs` (checksum-verified) for clean checkouts/CI.
- Engine updates independently, hash-verified, with rollback.
- Job pipeline: validate request → resolve formats via yt-dlp `-J` → download to `<name>.<ext>.part` → verify (exit code, ffprobe streams, duration, non-zero size) → convert/remux via ffmpeg → tag metadata/artwork → atomic rename → record.
- Concurrency limited by `maxConcurrentDownloads`; speed limit applied through yt-dlp rate limiter with tokens.
- Subtitles: download selected manual/auto-translated tracks; convert to `.srt`; sidecar next to output; embed when container supports it. Subtitle conversion failure is reported and never corrupts the media file.
- Errors: typed (`network`, `unavailable`, `drm`, `conversion`, `disk`, `cancelled`) with human copy; retry uses exponential backoff then user-triggered retry.
- Progress IPC throttled (≤ 4 events/sec per job) to keep the renderer responsive.

## 6. Vault cryptography details

- Master key `MK`: 32 random bytes (`crypto.randomBytes`).
- PIN/recovery KEK: Argon2id (memory ≥ 64 MiB, iterations tuned for ~250–500ms on reference hardware), 16-byte random salt, 32-byte output.
- `MK` wrapped with AES-256-GCM under each KEK; store nonce/tag/ciphertext + KDF params.
- File blob format: header (version, file id, salt/nonce base, chunk size) + independently authenticated chunks (`AES-256-GCM`, 12-byte nonce derived from file nonce + chunk index, AAD includes file id + chunk index) so authenticated decryption prevents reordering/truncation.
- Metadata index (names, types, durations, thumbnails) encrypted separately under `MK`.
- Lock zeroises key buffers where feasible, destroys active decryption streams and clears decrypted memory/temp data.
- Attempt throttling is UI + persisted counters; documentation is honest that a weak 6-digit PIN can be brute-forced offline if an attacker copies the vault files, so throttling + Argon2id + optional alphanumeric passcode is the recommended hardening path.

## 7. Security & privacy

- No telemetry. Logs stay local and never contain cookies or tokens.
- CSP in renderer HTML; no remote code execution in renderer. External links validated (`https:` only) and opened in the system browser.
- Main window navigation is locked to app URLs; embedded sites live in separate `WebContentsView` instances with distinct persistent partitions.
- Downloads and plugin content are untrusted; file names sanitised against traversal; plugin code sandboxed.
- Cookies, local storage and sessions never leave the machine.

## 8. Localization

- All user-facing copy goes through i18next keys; no hard-coded strings in components.
- `.ts` locale files share a typed key shape; a unit test asserts Arabic and English key parity.
- Arabic sets `dir="rtl"` and `lang="ar"`. Layout uses logical CSS properties. The brand lockup, numbers and media progress stay LTR where natural.

## 9. Quality bar

- Strict TypeScript, ESLint and Prettier in CI.
- Unit tests for pure logic: search/URL classification, settings normalisation, update version comparison, i18n parity.
- Integration/E2E (Playwright) for critical paths as they land: onboarding persistence, settings persistence, download job, player, vault unlock.
- Every milestone must pass `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`.
- No half-finished feature is presented as done; placeholders are explicitly labelled until their milestone.

## 10. Out of scope for 1.0

- Playlist/batch downloading (v1.1).
- Plugin catalogue/store (later).
- macOS / Linux builds.
- DRM, paywall or private-access bypassing.
- Cloud sync, accounts, telemetry, mobile/companion apps.
