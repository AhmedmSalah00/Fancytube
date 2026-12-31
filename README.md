# Fancytube

**Fancytube** is a Windows-first desktop media hub: browse and search the web for video and audio, download it in the quality you choose, organize it in a local library, play it offline, and keep private media locked in an encrypted vault.

> **Project status:** Milestones 0–1 complete — application foundation, shell, themes, English/Arabic (RTL), first-run welcome, and persisted settings. Browsing, downloading, playback, vault, and plugins are delivered in the milestones listed in [docs/ROADMAP.md](docs/ROADMAP.md).

## Stack

- **Desktop shell:** Electron + electron-vite
- **UI:** React 19 + TypeScript + custom CSS design tokens
- **State:** Zustand
- **Localization:** i18next + react-i18next (English / Arabic with full RTL)
- **Download engine (planned M3):** `yt-dlp`, `ffmpeg`, `ffprobe`, `deno`
- **Tests:** Vitest + Testing Library
- **Packaging:** electron-builder (NSIS installer for Windows x64)
- **License:** GPL-3.0-or-later

## Requirements

- Windows 10/11 x64
- Node.js 22 or newer (developed on Node 24)
- pnpm 10 or newer

## Getting started

```powershell
pnpm install
pnpm dev
```

Other useful commands:

```powershell
pnpm typecheck      # TypeScript checks for main/preload and renderer
pnpm lint           # ESLint
pnpm test           # Vitest unit tests
pnpm format:check   # Prettier
pnpm build          # Production build of all Electron targets
pnpm package:win    # Build the NSIS installer (x64)
```

## Project layout

```text
Fancytube/
├─ build/                    # Installer / executable icons
├─ docs/                     # Decisions, product spec and roadmap
├─ resources/
│  └─ icons/                 # Brand + navigation icons (UI PNGs and Windows ICOs)
├─ src/
│  ├─ main/                  # Electron main process
│  ├─ preload/               # Context-isolated bridge exposed to the renderer
│  ├─ renderer/              # React application
│  └─ shared/                # Types, constants and pure helpers shared everywhere
└─ tests/                    # Unit/integration tests
```

## Documentation

- [docs/DECISIONS.md](docs/DECISIONS.md) — the agreed product and engineering decisions
- [docs/SPEC.md](docs/SPEC.md) — complete functional and technical specification
- [docs/ROADMAP.md](docs/ROADMAP.md) — milestone plan and definition of done

## Responsible use

Fancytube is intended for media you own or are authorised to save. It does not include DRM circumvention, paywall bypassing, or bypassing private-account access controls. Users are responsible for respecting the rights of content owners and the terms of the sites they visit.

## License

GNU General Public License v3.0 or later — see [LICENSE](LICENSE).
