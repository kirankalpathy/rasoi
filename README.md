<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/rasoi-icon-inverse.svg">
  <source media="(prefers-color-scheme: light)" srcset="public/rasoi-icon-color.svg">
  <img src="public/rasoi-icon-color.svg" width="120" alt="Rasoi Logo">
</picture>

# Rasoi

**Personal Notes & Recipes for your kitchen.**

Rasoi is a local-first desktop recipe app for collecting, organizing, and cooking from your personal recipes. Your data stays on your device in a local SQLite database — no cloud account needed.

---

## What is Rasoi?

Rasoi helps you keep your recipes in one clean, private place. It’s built for everyday cooking: save recipes, organize them, find them quickly, and export them when you need.

### Why Rasoi?

- **Local-first & private** — recipes are stored on your device.
- **Built for cooking** — ingredients, steps, servings, prep/cook times, and dietary details in one view.
- **Clean and fast** — simple interface with light/dark themes and desktop-friendly navigation.

### What you can do

- **Create recipes** — add name, image, cuisine, course, dietary category, skill level, servings/yield, prep/cook time, ingredients, and method steps.
- **Organize recipes** — browse all recipes, favourites, and collections; filter, search, sort, and group recipes.
- **Cook with clarity** — view structured ingredients and step-by-step instructions, including sub-steps and markdown formatting.
- **Export PDFs** — export a recipe as a nicely formatted PDF.
- **Customize appearance** — adjust theme, font size, bold text, and title bar options in Settings.

---

## Download & Install

### macOS

1. Download the `.dmg` file from the [latest release](https://github.com/<your-user>/rasoi/releases).
2. Open the `.dmg` and drag **Rasoi** into your **Applications** folder.
3. **First launch (one-time):** macOS may warn that Rasoi is from an unidentified developer. To allow it:
   - Open **System Settings → Privacy & Security**.
   - In **Security**, click **Open Anyway** for Rasoi.
   - Open Rasoi again; it should launch normally after that.
4. Future updates can be installed from **Settings → Updates** once updater signing/release setup is configured.

> **Note:** The Privacy & Security step is a one-time activity on macOS for unsigned/unnotarized builds.

### Windows

1. Download the `.exe` installer from the [latest release](https://github.com/<your-user>/rasoi/releases).
2. Run the installer and follow the on-screen steps.
3. If Windows SmartScreen shows a warning, click **More info → Run anyway**.
4. Future updates can be installed from **Settings → Updates** once updater signing/release setup is configured.

> **Note:** The SmartScreen warning is a one-time activity for unsigned builds.

---

## How to Use Rasoi

### Everyday tasks

- **Add a recipe:** go to *Recipes* → *Add Recipe* → fill in details, ingredients, and method steps.
- **Edit a recipe:** open a recipe and click *Edit*.
- **Favourite a recipe:** use the favourite action on recipe cards or the recipe detail page.
- **Find recipes quickly:** use search, filters, sort, and grouping in Recipes/Favourites.
- **Export a recipe:** open a recipe detail page and click *Export PDF*.
- **Check for updates:** open *Settings → Updates*.

### Recipe details

- **Ingredients** — add quantity, measure, comments, and mark main ingredients.
- **Method** — write steps with markdown formatting; supports sub-steps and reorder/indent controls.
- **Metadata** — servings, yield, prep time, cook time, ready-in time, cuisine, course, skill level, and dietary category.

---

## Updates

Rasoi includes a built-in updater (Tauri updater).

1. Open **Settings → Updates**.
2. Click **Check for Updates**.
3. If an update is available, click **Download & install**, then **Restart** when prompted.

For updater releases to work, the repository must have:
- valid Tauri updater public key in `src-tauri/tauri.conf.json`
- `TAURI_SIGNING_PRIVATE_KEY` and `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` GitHub Actions secrets
- release workflow producing signed updater artifacts including `latest.json`

---

## For Developers

### Prerequisites

- **Node.js** (recent version)
- **Rust toolchain** (stable) — [rustup.rs](https://rustup.rs/)
- **Platform build tools:**
  - **macOS:** Xcode Command Line Tools (`xcode-select --install`)
  - **Windows:** Visual Studio C++ Build Tools + WebView2 Runtime

### Get started

```bash
npm install
npm run tauri:dev
```

### Build & checks

```bash
npm run typecheck
npm run build
npm run tauri:build
```

Build outputs go to `src-tauri/target/release/bundle/`.

### Useful scripts

```bash
npm run dev          # Vite dev server
npm run typecheck    # TypeScript checks
npm run build        # Frontend build
npm run build:bump   # Bump internal build number (yymmdd.increment)
npm run tauri:dev    # Desktop dev app
npm run tauri:build  # Desktop production build
```

### Project structure

- `src/pages/` — route-level screens
- `src/components/` — UI components by domain/common
- `src/services/` — data access, SQLite, exports
- `src/config/` — centralized app/recipe config
- `src/utils/` — pure helpers
- `src/theme/` — theming and design tokens
- `src/i18n/` — localization
- `src-tauri/` — Tauri/Rust desktop shell and plugins

### Contributing

1. Create a branch for your change.
2. Make focused updates and keep UX/text clear.
3. Run `npm run typecheck` (and relevant builds) before opening a PR.
4. Open a pull request describing what changed and why.

---

## Data & Privacy

- Rasoi is **local-first**. Your recipes are stored locally on your device.
- No cloud account is required for normal use.
- Export/share features only run when you explicitly use them.
