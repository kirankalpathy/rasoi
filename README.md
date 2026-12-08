<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/rasoi-wordmark-inverse.svg">
  <source media="(prefers-color-scheme: light)" srcset="public/rasoi-wordmark-color.svg">
  <img src="public/rasoi-wordmark-color.svg" width="220" alt="Rasoi">
</picture>

[![Latest Release](https://img.shields.io/github/v/release/kirankalpathy/rasoi)](https://github.com/kirankalpathy/rasoi/releases/latest) 
[![Build Status](https://github.com/kirankalpathy/rasoi/actions/workflows/build-release.yml/badge.svg?branch=main)](https://github.com/kirankalpathy/rasoi/actions/workflows/build-release.yml)

# Rasoi
**The Heart of Your Home Kitchen.**

Rasoi is a local-first desktop recipe app for collecting, organizing, and cooking from your personal recipes. Your data stays on your device in a local SQLite database — no cloud account, no lock-in.

---

## Table of Contents

- [Features](#features)
- [Cook Mode](#cook-mode)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
- [Development Scripts](#development-scripts)
- [Build & Release](#build--release)
- [Data & Privacy](#data--privacy)
- [Project Structure](#project-structure)
- [Contributing / Development Guidelines](#contributing--development-guidelines)
- [License](#license)

---

## Features

### Recipe management
- **Create and edit recipes** with name, image, cuisine, course, dietary category, skill level, servings/yield, prep/cook time, ingredients, and step-by-step method.
- **Rich ingredients**: quantity, measure, comments, and **Star Ingredient** marking (up to 3).
- **Method steps**: clear step ordering, markdown-capable instructions, and substep support.
- **Served With**: add multiple served-with items as linked recipes or free text; linked recipes open directly from recipe detail.
- **Validation and safeguards**: required-field validation, delete confirmation, undo/restore toast flow, unsaved-change confirmation, and helpful time warnings.

### Organize and discover
- **Browse recipes** in a responsive card/list experience with search, filters, sort, group, and pagination.
- **Grouping**: group recipes by fields like Skill Level/Course with group chips/counts and per-group pagination.
- **Persisted view state** so your browsing preferences are retained.
- **Favourites** for quick access to go-to recipes.
- **Collections** to group recipes by occasion, cuisine, meal plan, or any personal system.
- **Veg Only mode**: global toggle to focus on veg recipes across the app.

### Cook with confidence
- **Recipe detail view**: clean layout with key metadata, tags, ingredients, served-with items, and method.
- **Cook Mode**: immersive, hands-free cooking flow (see [Cook Mode](#cook-mode)).
- **PDF export**: export a recipe as a beautifully formatted PDF for printing or sharing, including ingredients, method, served-with, and brand styling.

### Personalize
- **Appearance settings**: light/dark/system theme, font size, bold text, and display preferences.
- **Global settings application**: appearance preferences are applied consistently across the app.
- **Local-first by default**: fast startup and private data storage on your machine.

### Desktop updates
- **In-app updates** in the installed desktop app: check for updates, download/install, view progress, and restart when ready.
- **About information**: version, build, and channel visible in Settings.

---

## Cook Mode

Cook Mode is Rasoi’s hands-free, immersive cooking experience designed to keep you focused while you cook.

- **Launch**: open a recipe and click **Cook Mode**.
- **Intro screen**: shows recipe image/name, a Cook Mode badge, and **Get Started**. A note explains that the timer starts when you begin.
- **Ingredients checklist**: review ingredients one by one, tap to check them off, and see Star Ingredients clearly marked. Long lists scroll inside the checklist area.
- **Step-by-step cooking**: view one method step at a time with large, readable text and progress tracking. The Rasoi wordmark appears above the recipe name on cooking slides.
- **Navigation**: use on-screen Previous/Next controls or keyboard arrows/Enter; Esc requests exit.
- **Cook timer**: elapsed cook time is shown alongside the current clock; it runs during cooking, pulses while active, and freezes on completion.
- **Stay awake**: optional Screen Wake Lock toggle (default on) helps keep your screen awake while cooking; falls back gracefully if unsupported.
- **Theme and font controls**: switch light/dark and adjust font size during Cook Mode without leaving the flow.
- **Safe exit**: exiting asks for confirmation so you don’t accidentally leave mid-cook.
- **Completion**: shows a finish screen with recipe name and total time taken, with options to go back to the recipe or cook again.

---

## Tech Stack

- **Desktop shell**: [Tauri 2](https://tauri.app/)
- **Frontend**: [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- **Build tool**: [Vite](https://vite.dev/)
- **UI**: [Ant Design](https://ant.design/) + [Tailwind CSS](https://tailwindcss.com/)
- **Icons**: [Lucide React](https://lucide.dev/)
- **Dates/time utilities**: [dayjs](https://day.js.org/)
- **Local database**: SQLite via [`@tauri-apps/plugin-sql`](https://tauri.app/plugin/sql/)
- **PDF export**: [jsPDF](https://github.com/parallax/jsPDF) + [jspdf-autotable](https://github.com/simonbengtsson/jsPDF-AutoTable)
- **Desktop updater**: [`@tauri-apps/plugin-updater`](https://tauri.app/plugin/updater/)

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (LTS recommended)
- [Rust](https://www.rust-lang.org/tools/install) (stable)
- Tauri platform prerequisites for your OS: [Tauri prerequisites](https://tauri.app/start/prerequisites/)

### Install dependencies

```bash
npm install
```

### Run in development (desktop)

```bash
npm run tauri:dev
```

### Run frontend only (web preview)

```bash
npm run dev
```

> Note: Tauri-native features (SQLite persistence, updater, native dialogs/plugins) are intended for the desktop app runtime.

---

## Development Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start Vite dev server |
| `npm run build` | Typecheck and build frontend |
| `npm run preview` | Preview frontend production build |
| `npm run typecheck` | Run TypeScript project typecheck (`tsc -b --pretty`) |
| `npm run build:bump` | Increment internal build number in `package.json` |
| `npm run tauri` | Run Tauri CLI |
| `npm run tauri:dev` | Run desktop app in development |
| `npm run tauri:build` | Build desktop app bundle |

---

## Build & Release

### Local desktop build

```bash
npm run build
npm run tauri:build
```

### Versioning

Rasoi uses:

- **App version** (`version`): semantic app release version (e.g., `2.0.0`) in `package.json`, `src-tauri/tauri.conf.json`, and `src-tauri/Cargo.toml`.
- **Build number** (`build`): internal build identifier in `package.json`, formatted as `<yymmdd>.<increment>`.

Bump the build number:

```bash
npm run build:bump
```

### Release workflow

- GitHub Actions workflow: `.github/workflows/build-release.yml`
- The workflow builds desktop artifacts and supports updater metadata/signing when configured.
- For updater releases, configure Tauri signing/public key and required repository secrets/endpoints as documented in Tauri updater docs.

### Release checklist (manual)

1. Update version/build and release notes.
2. Run `npm run typecheck` and `npm run build`.
3. Verify desktop app behavior (recipes, Cook Mode, export, settings, updates).
4. Create/push release branch or tag as per your release process.
5. Publish GitHub release artifacts.

---

## Data & Privacy

- **Local-first**: Rasoi stores recipe data locally on your device.
- **SQLite database**: desktop app data is stored in the app data directory as `rasoi-notes.db`.
- **No account required**: Rasoi does not require a cloud account for core recipe management.
- **Exports**: PDF export is user-initiated; files are saved where you choose.

> If you previously used an older Leaf Notes build, data does not auto-migrate because the app identifier/database name changed to Rasoi.

---

## Project Structure

```text
Rasoi/
├── public/                  # Static assets/icons
├── scripts/                 # Build/release helper scripts
├── src/                     # React frontend
│   ├── components/          # Reusable UI components
│   ├── config/              # App/recipe configuration
│   ├── context/             # React contexts (settings, etc.)
│   ├── i18n/                # Internationalization messages/provider
│   ├── pages/               # Route pages (recipes, settings, Cook Mode)
│   ├── services/            # Data/services (recipes, export, settings, updates)
│   ├── theme/               # Theme/provider/AntD theme config
│   ├── types/               # TypeScript types
│   └── utils/               # Shared utilities
├── src-tauri/               # Tauri/Rust desktop backend & config
├── AGENTS.md                # Engineering/product conventions
├── README.md
└── RELEASE-NOTES.md
```

---

## Contributing / Development Guidelines

Please read [`AGENTS.md`](./AGENTS.md) before making changes. Key expectations include:

- Keep changes **DRY**, remove dead code, and prefer clear naming.
- **No hardcoded user-facing strings** — use i18n keys.
- **No hardcoded colors** where theme tokens/utilities apply.
- Keep UI responsive, accessible, and consistent with existing patterns.
- Use TypeScript strict practices and avoid `any` unless justified.
- Run checks before submitting:

```bash
npm run typecheck
npm run build
```

---

## License

This project’s license is not currently specified in the repository. Add a `LICENSE` file if you intend to distribute it publicly.
