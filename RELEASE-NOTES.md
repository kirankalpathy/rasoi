# Release Notes

## `v2.1.0`

### Backup & restore (Experimental)
- Added backup/import for recipes and collections (**experimental**; format and flows may evolve).
- **Individual backup**: export a single recipe or collection as a YAML file (`.recipe.rasoi.yaml` / `.collection.rasoi.yaml`).
- **Bulk backup**: export all recipes or all collections as a ZIP containing YAML backups.
- **Import**: import `.yaml` / `.yml` / `.json` / `.zip` backups; collection backups embed related recipes and IDs are remapped safely on import.

### PDF export
- Replaced browser print flow with a reliable in-app PDF export (React PDF) using a save dialog.
- PDF uses 1-inch margins, white background, and includes recipe image, food label indicator, tag icons, stat cards, ingredients, method, and served-with sections.
- Preserved method markdown formatting (bold/italic/underline), star ingredients, and cleaner page breaks for long ingredient lists.
- Added footer with recipe name, page number, and Rasoi wordmark; set PDF metadata (author/creator) to Rasoi.

### Cook Mode & recipe view
- Added **Skip** on the ingredients step (jumps to method).
- Added an ingredients icon next to servings on method steps to jump back to ingredients.
- Made ingredients/servings chips consistent and small UI spacing refinements.

### Veg Only & collections
- Veg Only now greys out non-veg recipes (instead of hiding them) across grid/list views, including favourites and collections.
- Added a reusable Veg Only notice strip with a “Turn off” action and subtle in/out animation.
- Add-to-collection selection now allows all recipes; favourite/remove/move actions remain available in Veg Only mode.
- Made add-to-collection selection rows more compact and hid user-entered tags in that picker.

### Meal Planner (Experimental)
- Added **Meal Planner** in the sidebar (Overview) with **Daily** and **Weekly** views.
- Plan meals from today up to **a month** in advance; past planned days remain viewable (within available history).
- Calendar supports month/week/day navigation, week numbers, planned-day indicators, Sunday highlighting, and editable-range limits.
- Add meals per day by slot (**Breakfast, Brunch, Lunch, Snack, Dinner, Ad-hoc**) with fuzzy recipe picker; same recipe cannot be added twice to the same slot/day.
- Day cards show slot-grouped meals (collapsible), meal counts, expand/collapse-all, delete-meal/slot/day actions, and Veg Only restrictions.
- Today’s meals support **Accept** / **Defer** / **Undo** status actions (stored in DB), with semantic status chips/counts and non-clickable resolved rows.
- Overview shows a **Meals Planned (today)** stat card and a **Plan Meals** quick action.
- Added **Storage → Optimize Storage** in Settings to review and clear past meal-plan records.
- Added **Release Notes** view in Settings → About (rendered markdown).

### Search & UI
- Universal search: tag click opens search with dropdown; removed tag chips from search dropdown results.
- Improved error page with structured details and copyable diagnostics.
- Overview quick action changed to **Browse Collections**; added “View All” arrow action in Recently Added.
- Sidebar made more compact (especially when collapsed).

## `v2.0.0`

### Latest updates
- **Consistent stat cards**: shared `StatCard` used across recipe detail and Cook Mode for a consistent tinted icon-badge style; detail page includes Servings (+/- display-only scaling), Ingredients, Prep Time, Cooking Time, and Ready In with time-estimate note when servings are adjusted.
- **Reusable action components**: shared `IconButton`, `EditButton`, `DeleteButton`, and `RemoveButton` used across the app for consistent icon actions; remove actions use semantic red with plain/minus styling as appropriate.
- **Collection previews**: collection covers now use a consistent 2x2/3x3 image mosaic (up to 9 recipes), filling the preview; empty collections show a grey background with a collection icon. Previews are consistent in collection cards/list items and Universal Search.
- **Collection detail**: added icon-only Edit/Delete collection actions in the header (with tooltips) and edit/delete flows; add-to-collection modal greys out and disables non-veg recipes when Veg Only is on.
- **Recipe detail refinements**: colorful stat cards, alternating ingredient rows, larger readable ingredient/quantity values, wider quantity column, Star Ingredient marker, and Served With section with linked/unlinked handling.

### UI polish & reliability
- Added Rasoi-styled route error boundary for router/render errors (replaces default React Router developer error screen).
- Added/cleaned tooltips for icon-only controls in key areas.
- Updates card: up-to-date status strip styled like success toast; Force Update uses semantic warning styling.
- General visual consistency fixes across recipe cards/lists, badges, overlays, and controls.

### PDF export
- Improved ingredient text wrapping in PDF (long names/comments no longer overflow on one line).
- Updated PDF styling to match current Rasoi brand colors.
- Added **Served With** section to exported PDFs.
- Star ingredients render before the ingredient name in PDF.

### Cook Mode
- Added Rasoi wordmark above recipe name on Cook Mode slides (intro excluded as requested).
- Added timer note below Get Started: “Once you start, a timer tracks your progress until you finish the recipe.”
- Added tooltips for Cook Mode icon controls (Stay Awake, theme toggle, font size increase/decrease).
- Active primary Cook Mode buttons use a timer-like pulsating border/ring.
- Ingredient checklist improvements: star marker before ingredient, clearer “Check Ingredients (x of y)” / “All set, let’s cook!” states.

### Veg Only mode
- Added global, persisted **Veg Only / All** toggle in the app shell.
- Veg Only hides non-veg recipes, shows a neutral notice strip, and uses semantic/neutral toast feedback.

### Recipe & organization
- **Served With**: recipes can include multiple “Served With” items (linked recipes or free text). Detail view links known recipes, shows unlinked items clearly, and suggests saved served-with names in the form.
- **Star Ingredients**: “Main ingredient” renamed to **Star Ingredient** across the UI. Recipe form uses an inline star toggle next to the ingredient name (max 3), detail/Cook Mode/PDF show a star marker before the ingredient.
- **Ingredient form UX**: tab order in the ingredients table skips checkboxes/star/measure-clear controls, moving between text inputs for faster entry.
- **Grouping & browsing**: recipe grouping improvements with group chips/counts, per-group pagination, configured Skill/Course ordering, and disabled Custom Sort while grouping is active.
- **Favourites**: added pagination and improved favourites view behavior.
- **Collections/recipes**: unsaved-change confirmation when leaving dirty recipe/collection edits; recipe save opens the saved recipe detail page.

### Highlights
- Continued Rasoi polish with stronger recipe workflows, better Cook Mode UX, improved PDF export, and broader UI consistency.
- Added Veg Only mode, Served With support, Star Ingredient improvements, route error handling, and unsaved-change protection.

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
