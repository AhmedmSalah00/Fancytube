# Fancytube — Roadmap

Each milestone ends with `pnpm typecheck`, `pnpm lint`, `pnpm test` and `pnpm build` passing, plus a concise walkthrough for the project owner.

| Milestone                    | Scope                                                                                                                                                                                                                                                                                                             | Status   |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| **M0 — Foundation**          | Repo baseline, docs, tooling, TS/ESLint/Prettier/Vitest config, CI, icons imported, Electron window boots.                                                                                                                                                                                                        | Complete |
| **M1 — Shell & settings**    | Frameless window + controls, sidebar, Home/Search view, top tabs, theme system (dark/light/system), English/Arabic RTL, one-time animated Welcome, persisted Settings pages (Download, Notifications, Theme, Language, About + release check). Play/Downloads/Plugins/Vault show honest empty/placeholder states. | Complete |
| **M2 — Browsing**            | `WebContentsView` host, tabs for YouTube / Music / Google / TikTok / Facebook / Instagram, direct URL navigation, session partitions, native search cards for All/YouTube/Music/Playlists/Channels, injected download buttons + bridge.                                                                           | **Complete** |
| **M3 — Download engine**     | Bundled/updated yt-dlp + ffmpeg + deno, job manager, pipeline, subtitle extraction/translation, tagging, queue concurrency/speed limit, popup, Downloads page, notifications, history persistence.                                                                                                                | **Complete** |
| **M4 — Player**              | Library and built-in audio/video player with queue, subtitles, speed, PiP, fullscreen, resume, shortcuts.                                                                                                                                                                                                         | **Scaffolding**  |
| **M5 — Vault**               | Encrypted vault, setup/change PIN, recovery, unlock keypad, Show files, Choose files copy, export/remove, auto-lock, streaming playback.                                                                                                                                                                          | **Scaffolding** |
| **M6 — Adblocker & plugins** | Filter-list adblocker UI applied to embedded views; plugin manifest/sandbox, install from file/URL, installed list, template + docs.                                                                                                                                                                              | Planned  |
| **M7 — Release hardening**   | electron-updater via GitHub Releases, NSIS packaging, code-signing path, fetch-tools script + checksums, CI release workflow, E2E suite, security review, docs, 1.0.0.                                                                                                                                            | Planned  |
| **v1.1**                     | Playlist/batch downloading and follow-up polish.                                                                                                                                                                                                                                                                  | Deferred |

## Milestone 1 acceptance checklist

- [x] App boots into a frameless dark window with working minimise / maximise / close.
- [x] Sidebar navigation switches Home, Play, Downloads, Plugins, Settings; Theme popover switches Dark/Light immediately.
- [x] Theme and language persist across restart.
- [x] Arabic switches all Milestone 1 copy and mirrors layout to RTL.
- [x] First run shows the Welcome sequence; **Let's go** completes onboarding and is remembered; later launches go straight to the app.
- [x] Home search rejects empty input with the designed inline hint.
- [x] Settings → Download: folder picker works, max tasks and speed limit persist. _(Picker is wired to the native directory dialog; the smoke suite verifies persistence but cannot drive the OS dialog.)_
- [x] Settings → Notifications toggles persist with agreed defaults.
- [x] Settings → Theme + Language radios update immediately.
- [x] Settings → About shows version + repo link, auto-check toggle, and Check for update reaches GitHub Releases and reports a real status.
- [x] No TypeScript, lint or unit-test failures; production build succeeds.
