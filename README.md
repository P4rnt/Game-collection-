# PLAYFORGE — Game Collection

A category-first home for the small original games we build. The collection website is designed to make discovery quick: browse by mood, search, and launch a game without an account or download.

## Preview locally

```bash
python3 -m http.server 8000 --bind 0.0.0.0
```

Open `http://localhost:8000`. This is a static site; no build step is needed.

## Website

- `index.html` — landing page, navigation, category discovery, game library and About/manifesto.
- `style.css` — Playforge design system, responsive layout, CSS-built portal and game/category art, reduced-motion support.
- `app.js` — collection data, category filters, search, keyboard shortcut and mobile navigation.

## Add a game when ready

1. Put the game in `games/<category>/<slug>/` with an `index.html` entry point.
2. Add its metadata to `GAMES` in `app.js`.
3. Update the category counts/labels in `index.html` as the library grows.

Supported category keys in this first version: `space-shooter`, `arcade`, `puzzle`, and `action`.

## Current library

| Game | Category | Location |
|---|---|---|
| Starfang | Space shooter | `games/space-shooter/starfang/` |
