<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/rasoi-wordmark-inverse.svg">
  <source media="(prefers-color-scheme: light)" srcset="public/rasoi-wordmark-color.svg">
  <img src="public/rasoi-wordmark-color.svg" width="220" alt="Rasoi">
</picture>

[![Latest Release](https://img.shields.io/github/v/release/kirankalpathy/rasoi)](https://github.com/kirankalpathy/rasoi/releases/latest) 
[![Build Status](https://github.com/kirankalpathy/rasoi/actions/workflows/build-release.yml/badge.svg?branch=main)](https://github.com/kirankalpathy/rasoi/actions/workflows/build-release.yml)

# Rasoi
**The Heart of Your Home Kitchen.**

Rasoi is a personal recipe app for your desktop that helps you **save recipes, stay organized, plan meals, and cook with confidence**.

It’s designed to feel calm and simple — like your own digital recipe notebook.

- **Private by default:** your recipes stay on your device.
- **No account needed:** just open the app and start cooking.
- **Made for real kitchen use:** from saving a recipe to planning your week and following steps in Cook Mode.

---

## What you can do with Rasoi

### 1) Save recipes beautifully

Keep all your recipe details in one place:

- Recipe name, photo, cuisine, course, category, and skill level
- Prep time, cook time, and servings
- Ingredients with quantities (including fractions/ranges like `1/2`, `1 1/2`, `3-4`)
- Mark ingredients as **Optional** or **Star Ingredient**
- Step-by-step method
- Tags and “Also known as” names
- “Served with” suggestions (including links to other recipes)

Rasoi also helps prevent mistakes with helpful confirmations (like unsaved changes and delete confirmations).

### 2) Find recipes quickly

When your collection grows, Rasoi makes it easy to find what you want.

- Search recipes quickly
- Filter and sort your recipe list
- Switch between **grid** and **list** views
- Group recipes (for example by category/course/skill/cuisine)
- Mark favourites for quick access

### 3) Organize with Collections

Create collections for the way you cook.

Examples:
- Weeknight Dinners
- Family Favourites
- Festival Specials
- Quick Breakfasts

You can add recipes to collections, favourite collections, and browse them in a clean grid/list layout.

### 4) Plan meals ahead (Meal Planner)

The **Meal Planner** helps you plan what to cook.

- View by **Day** or **Week**
- Plan meals up to a month in advance
- View past plans (without editing them)
- Add meals to slots like **Breakfast, Lunch, Dinner, Snack**, etc.
- Search and pick recipes easily
- Remove or reorganize planned meals
- Delete a meal, a slot, or a full day plan

#### Today’s meal tracking
For today’s plan, you can:
- Mark a meal as **Accepted** (prepared)
- Mark a meal as **Deferred**
- **Undo** if you clicked by mistake

Rasoi shows clear status colors and counts so you can see what’s done and what’s left.

### 5) Cook with focus (Cook Mode)

**Cook Mode** gives you a step-by-step cooking view so you can stay focused in the kitchen.

- Start Cook Mode from any recipe
- See an ingredients checklist before you begin
- Follow one step at a time
- Track cooking time
- Use Next/Previous controls (and keyboard navigation)
- Keep screen awake (when supported)
- Adjust theme/font size while cooking

It also asks before exiting, so you don’t accidentally leave mid-cooking.

### 6) Focus on Veg recipes (Veg Only mode)

Turn on **Veg Only** mode when you want to see only vegetarian options.

- Non-veg recipes are greyed out where needed
- A clear notice tells you when Veg Only mode is on
- You can turn it off anytime

### 7) Export and backup your recipes

#### PDF export
You can export a recipe as a nicely formatted PDF to print or share.

#### Backup & Restore (Experimental)
You can also back up your recipe data and restore it later.

- Export a single recipe or collection
- Export everything as a backup file
- Import backups back into Rasoi

This is useful if you want an extra copy of your recipes.

### 8) Personalize Rasoi

Make Rasoi feel comfortable for you.

- Light / Dark / System theme
- Font/display settings for better readability
- A clean Home page with quick actions and helpful stats

### 9) Keep things tidy

Rasoi includes a **Storage** option in Settings to clean up old meal-plan history when you no longer need it.

---

## Quick Start

1. **Add your first recipe**  
   Open **Recipes** and click **New Recipe**.

2. **Organize it**  
   Mark favourites or add it to a collection.

3. **Plan your meals**  
   Open **Meal Planner** and add recipes to your day.

4. **Start cooking**  
   Open a recipe and click **Cook Mode**.

5. **Keep a backup** (optional but recommended)  
   Export a PDF or create a backup from the app.

---

## Data & Privacy

Rasoi is built to be personal and private.

- Your recipes are stored **on your device**
- No account or login is required
- Exports/backups are created only when you choose to

> Tip: If your recipes are important to you, create backups from time to time.

---

## Troubleshooting

### I can’t find a recipe
- Try the search bar
- Clear filters/grouping
- Check if **Veg Only** mode is on

### A recipe is greyed out
- **Veg Only** mode is probably enabled. Turn it off from the notice.

### I can’t edit a meal plan day
- Past days (and days outside the allowed planning range) can be viewed, but not edited.

### I want to move my recipes to another device
- Use **Backup & Restore** to export your data, then import it on the other device.

---

## For Developers (Optional)

If you want to run Rasoi locally:

```bash
npm install
npm run tauri:dev
```

For more technical project details, see [`AGENTS.md`](./AGENTS.md) and [`RELEASE-NOTES.md`](./RELEASE-NOTES.md).

---

## License

This project is licensed under the **GNU General Public License v3.0 (GPL-3.0)**. See [`LICENSE`](./LICENSE).
