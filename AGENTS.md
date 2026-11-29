# AGENTS.md — Rasoi Project Guidelines

This document summarizes the engineering and product conventions for **Rasoi**. Any human or AI agent working in this repository should follow these rules to keep the codebase consistent, maintainable, and safe to evolve.

## 1. Project context

- **App**: Rasoi is a **local-first recipe desktop app** (Tauri + React + TypeScript + Vite), focused on collecting and organizing recipes with data stored on the user’s device.
- **Primary stack**: React 19, TypeScript (strict), Vite, Tauri 2, Ant Design, Tailwind CSS, Lucide icons, dayjs.
- **Native/storage**: Desktop app uses Tauri plugins for native capabilities. SQLite via `@tauri-apps/plugin-sql` can be used for local persistence when needed.
- **Working directory**: project root is `Rasoi/`.

## 2. Core engineering principles

### DRY (Don’t Repeat Yourself)
- Reuse shared logic, types, utilities, and UI patterns instead of duplicating behavior.
- Extract common formatting/calculation/display logic into `src/utils/*`, services, hooks, or shared components.
- When you see repeated validation, mapping, or status/label logic, centralize it.

### No dead code
- Do not leave unused components, files, exports, hooks, services, types, or dependencies.
- Remove legacy paths only when safe and intentional; if migration/compatibility code is required, keep it clearly scoped and documented.
- Prefer fixing root causes over adding parallel “temporary” implementations.

### Modular, maintainable structure
- Keep responsibilities separated:
  - **`src/pages/`**: route-level composition.
  - **`src/components/`**: presentational/feature UI, grouped by domain.
  - **`src/hooks/`**: data access/state hooks.
  - **`src/services/`**: persistence/business operations (Tauri/native integrations).
  - **`src/utils/`**: pure helpers.
  - **`src/types/`**: shared domain types/interfaces.
  - **`src/i18n/`**: localization/messages/translation helpers.
  - **`src/config/`**: navigation and app-level configuration.
  - **`src/theme/`** and **`src/index.css`**: theming/design tokens.
  - **`src/context/`**: React contexts/providers.
- UI components should not access storage/native APIs directly; go through hooks/services.
- Keep files focused. Split complex screens into smaller components.

### Configurability over hardcoding
- Prefer named constants, shared config, theme tokens, and utilities over magic numbers/strings.
- Validation limits, status mappings, format options, and app-level labels/behavior should be easy to find and change.
- **Centralized external/API config**: dynamic values such as API endpoints, remote paths, request defaults, and integration constants must be kept in centralized configuration files (e.g. `src/config/*`).
- Reuse centralized formatters/utilities where the app supports them.

## 3. TypeScript and code quality

- **Strict TypeScript**: follow `tsconfig.app.json` strict settings (`strict`, `noUnusedLocals`, `noUnusedParameters`, etc.).
- **No `any`**. Use precise types, generics, unions, and `unknown` + narrowing when needed.
- **Enums for fixed value sets**: for known fixed values, define centralized string enums or `as const` objects with derived union types. Reuse them in types, validation, UI options, i18n key maps, normalization, and calculations.
- **Centralized enums/constants**: define in shared modules (`src/types`, `src/config`) and avoid duplication.
- Keep imports/exports clean; avoid unused symbols.
- **Quality gate**: run `npm run typecheck` after meaningful TypeScript changes.

## 4. UI/UX and design system conventions

- **Consistent patterns**: match existing layout, naming, spacing, labels-above-values detail views, and list/detail patterns.
- **Design language**: preserve the Rasoi design language. Use `rasoi-*` tokens/classes (e.g. `rasoi-card`, `rasoi-label`, `rasoi-value`, `rasoi-button`) and centralized theme tokens. Do not hardcode colors.
- **Theming**: support light/dark/system using existing theme providers/tokens.
- **Semantic colors**: use semantic CSS vars/Tailwind mappings/AntD theme for info/success/warning/error states. Do not introduce ad-hoc semantic colors.
- **No hardcoded colors**: do not hardcode hex/rgb/hsl/named colors in components/pages/styles. Add new colors centrally in theme tokens/CSS vars/Tailwind/AntD theme first.
- **Busy indicator (global blocking)**: use `BusyIndicatorProvider` / `useBusyIndicator().setBusyIndicator` for blocking operations. Whenever `setBusyIndicator(true)` is called, the same function must call `setBusyIndicator(false)` in `finally`.
- **Responsive layout**: UI must be responsive. Avoid fixed heights/min-heights that force unnecessary internal scrollbars.
- **Scalable UI**: respect global text scale/font weight settings. Do not use fixed pixel font sizes that prevent scaling; prefer rem/em/theme tokens/scalable Tailwind/AntD typography.
- **Ellipsis tooltip**: whenever text is truncated with ellipsis, show full text in tooltip on hover/focus. If not ellipsized, no tooltip.
- **Icons and components**: use Lucide icons and AntD components consistently. Lucide stroke weight is controlled globally by `--rasoi-icon-stroke-width` in `src/index.css`; do not set per-icon `strokeWidth` unless documented.
- **Reuse over re-engineering**: prefer AntD/Tailwind/React/Tauri built-ins and existing shared components before custom implementations.
- **Dropdown consistency**: keep dropdown/select UX and styling consistent across the app.
- **Unsaved changes guard**: show navigation guard only when user has actual changes from initial/loaded state. Compare against initial snapshot; do not mark dirty on mere `onValuesChange`.
- **Search boxes**: search boxes should use generic placeholder `Search`.
- **Wizards/popups**: validate current step before moving next. Dependent popups should return user to the original wizard/popup.

## 5. Internationalization (i18n)

- User-facing text should use i18n (`t()` via `useI18n`, `translate()` in non-React contexts).
- Do not hardcode user-facing labels/placeholders/validation/toasts/titles/button text/accessibility labels when they belong in i18n.
- Add keys to `src/i18n/messages/en.ts` with structured domain naming (`common.*`, `nav.*`, `settings.*`, etc.).
- **Avoid i18n duplication**: check for existing keys before adding new ones; reuse shared keys when semantics match.

## 6. Data, domain, and business rules

- Preserve established domain behavior unless a change request explicitly updates it.
- **Local-first/privacy**: user data stays on device by default. Be explicit and careful with any export/import/network feature.
- **Backups/restore/exports**: if implemented, use Tauri dialog/fs flows where applicable; keep data portable and schema-compatible; handle cancel/no-op cases gracefully.
- **Schema/backup discipline**: when persisted data shape changes, update backup schema validation and backup/restore engines together; ensure backup/restore is not broken.
- **Restore validation**: every restore/import path must perform full schema and record validation before applying data. Never bypass validation based on envelope/header flags.
- **Storage consistency**: clear/reset/delete flows must keep all storage layers consistent.
- **Domain invariants**: enforce domain invariants at validation, normalization, save, and restore boundaries.
- **Centralize computations**: derived/calculated values must be implemented in shared canonical helpers and reused consistently across UI, services, persistence, and exports.

## 7. Testing/verification and change discipline

- Run `npm run typecheck` for TypeScript changes.
- Tauri native runtime verification (`npm run tauri:dev` / `npm run tauri:build`) may require a local Rust toolchain; if unavailable, state what was not verified.
- Make minimal, targeted changes that fit existing patterns.
- Do not introduce secrets, destructive behavior, or hidden data loss. For risky operations, follow confirmation/safeguard patterns.
- Update documentation when behavior or workflows change.
- **Commit discipline**: one feature per commit. If current changes are not committed, suggest a commit message and ask the user to commit before moving to unrelated work. Never batch unrelated changes into one commit.

## 8. When unsure

- Inspect existing implementations before adding new patterns.
- Prefer consistency with the current codebase over novel abstractions.
- If a rule conflicts with a new product requirement, implement the requirement clearly and update this `AGENTS.md`.

## 9. Git and version control (manual-only)

- **Never use any git commands** that mutate repository state (commit, add, push, tag/release, etc.).
- These are **strictly manual actions**. No agent is allowed to perform them, **even if explicitly commanded**.
- You may only **guide the user** (suggest commands, commit messages, steps).
- Read-only inspection commands (`git status`, `git diff`, `git log`, `git show`) may be used when needed.

## 10. Versioning, build numbers, and release notes

- **Version bump → release notes**: whenever app `version` is bumped (in `package.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml`, and `Cargo.lock`), update `RELEASE-NOTES.md` in the same change.
- **Release notes format**: non-technical and end-user friendly. Update `RELEASE-NOTES.md` before completing the task. Check current app version in `package.json` before updating; do not create a new version section unless version was actually bumped.
- **Internal build number**: top-level `build` in `package.json` uses `<yymmdd>.<increment>`. Before committing/publishing another build with same app version, increment build number and include updated `package.json`.
- The current build number is shown in **Settings → About** after the version.


## 11. Cook Mode and immersive routes

- **Route isolation**: Fullscreen/immersive experiences (like Cook Mode) should render outside the main app layout so shell chrome does not interfere.
- **TitleBar hiding**: Use the `rasoi-cook-mode` class on `document.documentElement` and dispatch a `rasoi:cookmode` window event when entering/leaving. TitleBar should listen to `hashchange` and `rasoi:cookmode`, not a broad MutationObserver on all HTML class changes.
- **Wake lock**: Use the Screen Wake Lock API (`navigator.wakeLock.request('screen')`) behind a user toggle, handle unsupported/denied cases gracefully, and re-acquire on visibility change when enabled.
- **Timers/state**: Keep cook timers in component state derived from timestamps (`startedAt`/`endedAt`) and update via interval; freeze on completion and reset on restart.
- **i18n and accessibility**: All user-facing Cook Mode text must use i18n keys. Icon-only controls must have `title` and `aria-label`.
- **Styling**: Prefer shared theme tokens/Tailwind utilities; scoped visual effects in immersive mode should be contained and avoid global side effects.
