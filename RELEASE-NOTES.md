# Release Notes

## v1.0.0

### Highlights
- **Rasoi 1.0.0** marks the first stable release of the local-first desktop recipe app for your kitchen.
- Complete rebrand and product polish from the earlier Leaf Notes prototype to **Rasoi** (`com.rasoi.app`), with a refreshed identity, iconography, and consistent visual language.

### Cook Mode (new)
- Added a hands-free **Cook Mode** from the recipe detail page for an immersive, step-by-step cooking experience.
- **Intro**: shows the recipe image, “Let's cook” heading, Cook Mode badge, and a clear Get Started action.
- **Ingredients checklist**: tap-to-check ingredients with visual completion state, main-ingredient tag, and internal scrolling for long lists.
- **Step-by-step method**: one step at a time with large readable markdown text, progress indicator, and Previous/Next navigation (first step returns to ingredients).
- **Completion**: celebratory finish screen showing the recipe name and total cook time (“You did it in, 1 hr 15 min 3 sec” style).
- **Controls**: top-left clock and elapsed cook timer (red recording indicator while running, static at completion), top-right warning Exit with confirmation modal, bottom-left icon-only Stay Awake and Light/Dark toggles with tooltips.
- **Practical UX**: Screen Wake Lock support (default on, graceful fallback), responsive layout, no unnecessary scrolling, and light/dark theme support.

### Recipe experience
- **Recipe management**: create, edit, delete, restore, favourite, and organize recipes with images, cuisine, course, dietary category, skill level, servings/yield, prep/cook time, ingredients, and method steps.
- **Recipe detail**: polished layout with image and ingredients side-by-side on desktop, compact ingredients table, main-ingredient indicator, markdown method steps, and clear metadata/tags.
- **Recipe form**: improved add/edit flow with sectioned layout, validation, ingredient/method editing controls, main-ingredient limits, and helpful time warnings.
- **Browse & find**: search, filters, sort, group, pagination, and persisted view state for fast recipe discovery.
- **Collections & favourites**: organize recipes into collections and quickly access favourites.

### Export and sharing
- **PDF export**: Folio-style recipe PDF export with layout tuned to match the app’s recipe presentation, including image/ingredients layout, compact ingredient table, method formatting, tags/meta, and reliable visual symbols.

### Settings, updates, and app polish
- **Settings**: Appearance controls (theme, font size, bold text, display options), About information (version/build/channel), and Updates.
- **In-app updates**: desktop update check/download/install flow with progress, restart prompt, and clear status/error messaging.
- **Busy indicator**: consistent loading/processing feedback across key flows.
- **Accessibility & i18n**: user-facing strings routed through i18n keys; icon controls include labels/tooltips; theme and font settings apply globally.

### Platform and engineering
- **Local-first desktop app**: Tauri + React + TypeScript + Vite, with local SQLite storage and no cloud account required.
- **Build/release tooling**: build number bump script and GitHub Actions release workflow for desktop builds.
- **Version**: 1.0.0 (stable).
