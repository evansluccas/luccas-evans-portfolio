# Luccas Evans — The Map

An explorable, game-style portfolio. The career is a world of floating islands: each landmark is a chapter, and travelling between them tells the story.

```bash
npm install
npm run dev
```

## Where things live

- `src/data/world.ts` — places, chapters, achievements, consulting offers, character sheet (gear, stats, skill unlocks).
- `src/data/content.json` — projects/case studies, abilities, memories, contact. Generated: `python3 scripts/build-content.py`
  - `scripts/raw/` — export of the old Lovable/Supabase content.
  - `scripts/extra-projects.json` — hand-written case studies (Agile Flix, Aristo churn, Sala Obeya).
- `src/world/RealmMap.tsx` — the map: floating islands, landmarks, routes, sky backdrop.
- `src/ui/` — game HUD, side panel, character sheet, quest log, case-study reader.
- `src/timeOfDay.ts` — morning / golden hour / night lighting from the visitor's local clock.
- `public/media/` — photos and the resume PDF.

## Controls

`1`–`9` travel · `←`/`→` previous/next chapter · `C` character sheet · `L` quest log · `0` whole map · `Esc` close

Preview a lighting: `?time=day`, `?time=dusk` or `?time=night`.
