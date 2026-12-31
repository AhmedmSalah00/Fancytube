# Fancytube — Decision Log

This file records product and engineering decisions that have been explicitly agreed with the project owner. A decision stays in force until it is changed here.

## Product identity

| #   | Decision                                                                                                                                                                                                                                                        |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1  | The product is **Fancytube**. It was previously sketched as "Freetube"; the name was changed to avoid confusion with the existing FreeTube project.                                                                                                             |
| D2  | Repository: public GitHub repo `AhmedmSalah00/Fancytube`. License: **GPL-3.0-or-later**.                                                                                                                                                                        |
| D3  | The local project lives at `E:\Projects\T3 projects\Fancytube`. The old `Freetube` folder is only an asset source.                                                                                                                                              |
| D4  | Visual direction: dark-first, polished interface derived from the logo palette (charcoal/near-black surfaces, red-orange-magenta brand accents, yellow used sparingly for secondary highlights). Light theme receives equal attention. Default theme: **Dark**. |
| D5  | The logo lockup is **Fancy** (red italic serif) + icon + **tube** (clean sans). Assets may be vectorised/recreated from the supplied designs and icons.                                                                                                         |
| D6  | Launch languages: **English (LTR)** and **Arabic (RTL)**. The entire application mirrors correctly in Arabic.                                                                                                                                                   |

## Platform, scope and delivery

| #   | Decision                                                                                                                                      |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| D7  | Windows 10/11 x64 is the first target. macOS and Linux are out of scope until after Windows v1.                                               |
| D8  | Delivery is phased in milestones (see `ROADMAP.md`). All designed screens are required for 1.0.                                               |
| D9  | No additional SnapTube features beyond the mockups and the agreed extras were requested.                                                      |
| D10 | Agreed extras: paste link / direct URL, pause/resume/cancel/retry, open folder / delete history, vault export/remove.                         |
| D11 | **Playlist/batch downloading is deferred to v1.1.** It is not part of 1.0.                                                                    |
| D12 | TikTok, Facebook, Instagram tabs and third-party plugins ship marked **Beta**, because external sites and extractors are inherently volatile. |
| D13 | No Windows code-signing certificate is owned yet. Development builds stay unsigned; signing is revisited before a public 1.0 release.         |

## Responsible-use boundary

| #   | Decision                                                                                                                                                                                                                                                |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D14 | Fancytube does **not** implement DRM circumvention, paywall bypassing, or bypassing private-account access controls.                                                                                                                                    |
| D15 | This is not a curated allowlist: the browser may open any URL, and the engine may attempt any non-DRM media that `yt-dlp` or a plugin can resolve. Users may browse while signed into their own accounts; sessions remain local and are never uploaded. |
| D16 | Users are responsible for only downloading media they own or are authorised to save. A short notice is shown during onboarding / in About.                                                                                                              |
| D17 | Plugin scope is limited to site/extractor adapters and filter-list packs. No DRM-related plugins and no unsandboxed Node access.                                                                                                                        |

## Search, browsing and downloads

| #   | Decision                                                                                                                                                                                                                                                       |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D18 | **Search/URL input behaviour:** if the input is a URL, the built-in browser opens it directly and injects download buttons where videos are detected. If it is words, the default search runs.                                                                 |
| D19 | Native cards power **All, YouTube, Music, Playlists and Channels**; All mixes top YouTube + YouTube Music results. **Google, TikTok, Facebook and Instagram** open the real site inside the in-app browser, with the download button injected where supported. |
| D20 | No other sites are built in as first-class tabs at launch. Additional sites are supported through direct URLs and plugins.                                                                                                                                     |
| D21 | Download popup: Type (Video + audio / Audio only) → Format → Quality, showing only genuinely available options. Defaults: Video + audio, MP4, 1080p. Default folder: `Downloads\Fancytube`. Choices are remembered.                                            |
| D22 | Formats: video MP4/MKV/WebM; audio MP3/M4A/FLAC/WAV/Opus. Subtitles: selected manual tracks + auto-translate targets, saved as `.srt` sidecars and embedded when the container supports it. Audio is tagged with title/artist/album/artwork.                   |
| D23 | Speed limit presets: Unlimited, 50, 20, 10, 5, 2, 1 MB/s. Unlimited is the default. Max download tasks default: 4. Pre-release size is an estimate; final size is real.                                                                                        |
| D24 | Download pipeline is transactional: validate → metadata/artwork → `.part` download → verify → convert/tag → atomic move to final folder. Retries/resume are supported; partial files are never shown as complete.                                              |

## Player, vault and plugins

| #   | Decision                                                                                                                                                                                                                                                                                                               |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D25 | The player is designed by the implementer: video + audio playback, seek, volume, speed, fullscreen, picture-in-picture, subtitles, resume, keyboard shortcuts, queue/playlist, shuffle/repeat, and a designed audio "now playing" view.                                                                                |
| D26 | Vault: Choose files **copies** files into the encrypted vault; originals stay untouched. Video/Music tabs auto-classify files. Files, names and thumbnails are encrypted at rest.                                                                                                                                      |
| D27 | Vault cryptography: AES-256-GCM chunked encryption, Argon2id PIN derivation, random master key wrapped by PIN and optional recovery answer. Change PIN rewraps the master key. 6-digit PIN, attempt throttling, lock manually/on app close/after 5 minutes idle, no back door, encrypted data never left in Downloads. |
| D28 | Vault recovery question is optional. If the user skips it, the UI clearly warns that a forgotten PIN means the files are unrecoverable. Export and remove actions live inside the unlocked vault.                                                                                                                      |
| D29 | Plugins page contains Adblocker plus an **Installed plugins** item. Built-in adblocker is filter-list based (EasyList/uBlock-style), on by default, with allowlist, custom filters and list updates.                                                                                                                   |
| D30 | Plugin installs in 1.0 come from local files or URLs, with a manifest, permissions, sandboxed execution, a template and documentation. A plugin catalogue/store is deferred.                                                                                                                                           |

## Look, updates, notifications and release

| #   | Decision                                                                                                                                                                                                |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D31 | Default theme is Dark even when the OS is light; "Use system setting" is an explicit option. The sidebar Theme button offers Dark/Light; Settings → Theme offers Use system setting/Dark/Light.         |
| D32 | Fonts: Inter/Manrope for Latin UI, Cairo or IBM Plex Sans Arabic for Arabic, Playfair-style italic serif for the "Fancy" wordmark.                                                                      |
| D33 | Distribution: GitHub Releases, public repo, stable channel, NSIS installer. Update checks run silently at startup (toggle on by default); the user is prompted before downloading/installing an update. |
| D34 | The downloader engine (`yt-dlp`, extractors) updates separately from the app and is hash-verified.                                                                                                      |
| D35 | Notifications: progress notifications are throttled to milestones (not every percent); completion and error notifications are separate. Defaults: progress ON, completed OFF.                           |
| D36 | Tooling: Electron + React + TypeScript + electron-vite, Vitest/Testing Library, ESLint, Prettier, GitHub Actions CI.                                                                                    |
