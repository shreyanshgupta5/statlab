# ONE F1 / StatLab app — notes for Claude

This branch (`app-v2`) is the ONE F1 progressive web app, live at https://shreyanshgupta5.github.io/statlab/
(GitHub Pages serves `main`). Video and Instagram content live on the `content` branch and are worked on in a separate session.

## Ship a change
1. Bump `APP_VERSION` in `app.js` (e.g. `"v66"` → `"v67"`) and `VERSION` in `sw.js` (`"statlab-v66"` → `"statlab-v67"`) together.
   Read the file before writing it: `open(f,'w').write(open(f).read()...)` empties the file (it did to sw.js in v70–v71).
2. Check in a browser at phone size with Playwright (390×844): no page errors. Set `localStorage onef1.welcomed.v1 = "1"` and
   `sessionStorage onef1-splash = "1"` to skip the welcome guide and the intro.
3. Commit, then deploy: `git push -q origin app-v2 && git push -q origin app-v2:main`.
4. Give the user the link above. They want the updated link after each change.
Never add a workflow that pushes to `main` automatically.

## Map
- `index.html`: shell, intro splash (logo on app black, then it lands in the header), header with the Guide button, glass tab bar.
- Tabs (v88): Home `#/`, Season `#/season` (was Lab; `#/lab` still works), Play `#/play`, More `#/more` (v96; was Archive, `#/archive` still opens its Seasons section).
  The Weekend tab is gone (v88): its data lives on Home (`WEEKEND.homeWeekend`: chips per session, tiles + top 10 / all).
  Tapping a session's top 3 on Home opens `#/weekend/<fp1|fp2|fp3|sq|sprint|q|race>`: that one session in full
  (qualifying = Q1/Q2/Q3 table, team-mate gaps, speed trap, team order, conditions). `#/weekend` alone still opens the all-sessions page.
- More (v96, `viewMore`): sections Seasons · Great races (v109, `moreRaces`/`raceStories`: 5 per decade, 40 races; stories, timelines
  (when, icon, text) and controversies hand-written in `tools/build_great_races.py`; classification, points going in (`stake`) and
  1996+ lap-by-lap positions from Jolpica → greatraces.js. Slides: chips · stake bars · timeline · lap chart or grid→flag chart ·
  controversy · margin · top six. Story slides take `html` and `ms` (own duration)) · Drivers · Teams · Legends · Compare (`#/more/<section>`, `#/more/drivers/<id>`,
  `#/more/teams/<id>`, `#/more/compare/<a>/<b>`; v97: Compare has a search box per driver plus the dropdown). Drivers/Teams/Legends/Compare read alltime.js (career totals for every podium
  finisher, champion and current driver; poles = started from pole). Seasons (`viewArchive`, `archiveStories`): every season 1950–last year as a story circle (champion, title fight, constructors,
  winners) plus all-time record stories, played in the home story viewer. Data: archive.js from `tools/build_archive.py` (Jolpica).
- `app.js`: everything else (routes `#/`, `#/weekend`, `#/play`, `#/season`, `#/news/ID` (articles, no tab), `#/race/N`, `#/driver/ID`, `#/welcome`, …).
  - `helmet(id, opts)` draws every driver image. It shows a cartoon portrait when `portraits.js` lists one, else the helmet (`helmetSVG`).
  - Home (v89): stories row, then ONE weekend card (`#home-last`: `upNext` + `latestSession` as the offline placeholder, replaced by
    `WEEKEND.homeWeekend` = up next + countdown, one chip per session, the chosen session's top 3 only, lights out + calendar),
    then the win predictor (v114, `#home-predict`, weekend.js `predictWin`/`drawPredict`/`homePredict`: race-day score = 0.6 × long-run gap
    + 0.4 × one-lap gap (FP2 ×2, FP1 ×1, FP3 ×1.5), +0.05s per grid slot after qualifying, up to +0.15s for weak last-5 form;
    chance = softmax(−score/0.3s); first paint from practice.js, then live sessions), Latest updates, following, standings.
  - Race preview: weekend schedule (`weekendSchedule`). Race analysis: `raceInsights`.
    Season tab (v98, styled on the MotoGP app's Results screen): sub-tabs Results · Standings · Insights (`seasonShell`).
    Results (`viewResults`, `#/season/results/<round>/<fp1|fp2|fp3|sq|sprint|q|race>`): GP + session pill selects, then rows of
    pos · portrait on a team-colour tile · number + name / team · time + "gap 1st / prev" (race: gap + points). Race and
    qualifying come from data.js; other sessions (and rounds not yet in data.js) load live via `WEEKEND.sessionData(round, slug)`.
    Standings (`viewStandings`, `#/season/standings[/teams]`): points + gap 1st/prev. Insights (v99, `#/season/insights`, `#/season/r/N`; one pill select Whole season / round): plain-language cards (`inCard`):
    a question, the answer in big type, one sentence in everyday units (seconds a lap, seconds over a race, places gained),
    a top-5 chart and the rest behind a tap. Season: race-day pace, one-lap pace, tyres, wins, form (last 5), development.
    Round: who won (podium), race pace, pole, places gained, top-10 tyre strategy (`viewSeasonSimple`, `viewSeasonRound`).
    Keep it simple: no percentages or deep tables. lab.js still feeds quali pace and development.
- `weekend.js`: the Weekend tab (replaced News in v74). Reads OpenF1 live in the browser (CORS open, queued ~0.65s apart
  because the free API rate-limits), analyses each finished session (timesheet, long runs, ideal laps, speed trap, teams, tyres,
  flags; quali results + team-mate gaps; race result, strategy, pit stops) and caches finished sessions in localStorage.
  One page (v75): stat tiles, then race / qualifying as they happen, then all practice sessions side by side (no prose).
  `#/weekend/m<meeting_key>` opens any past weekend (handy for testing; Qatar 2025 = m1275). practice.js is the offline fallback.
  v115: practice and qualifying session pages open with "Where P1 and P2 are fastest" (`whereFastest`): both best laps' car_data speed
  integrated to distance and re-anchored at the official sector boundaries (raw speed or x/y alignment drifts by ±0.5s), 24 mini-sectors
  coloured on P1's x/y track map, sector winners, speed trace + running gap; cached per session in localStorage (`where4.` keys).
- `play.js`: Play tab games: Lights Out (v105: start types picked on the intro, `START_TYPES`, carried in challenge links as the mode:
  Classic; Clutch launch = hold through the lights, release on lights out, then keep a wheelspin needle in the green for 1.6 s,
  score = reaction + launch loss (own personal best, not on the reaction board); Aborted starts = seeded amber abort, any tap = jump),
  Higher or Lower, Guess the Track, Podium Predictor, Corner Speed (v93: guess the fastest
  qualifying apex speed of a corner marked on the track map; v95: the clue is a reference corner in blue with its apex speed;
  readings more than 12% off the field median are ignored because a few telemetry traces are misaligned; data from duels.js). Pit Wall and Grid Draft were tried
  in v92 and removed in v94 at the user's request (see git history if they come back).
- `stories.js`: hand-written "burning" stories (label, date, cover, slides). New `id` = shows as unseen again.
- `portraits.js` + `portraits/`: driver portraits, 320×320, all framed the same way (v106): face width ≈180 px, face centre at (160, 138),
  found with OpenCV's frontal-face detector; keep new portraits to that framing. Cartoon driver portraits (spec and style prompt: `content/faces/PORTRAITS.md` on the `content` branch).
- `styles.css`: tokens (`--bg #0E0F12`, `--card`, `--fg`, `--red`) and versioned blocks appended at the end.
- `sw.js`: offline cache (CORE list) and network-first for the data files. Add any new JS file to both lists.
- Data files are generated: `data.js` (season + news), `racedetail.js`, `lab.js`, `duels.js`, `previews.js`, `analysis.js`, `practice.js`, `pace.js`, `archive.js`, `alltime.js`, `greatraces.js`.
- Stories row: sorted newest first. Hand stories in `stories.js` (themes: next GP, contracts, rule changes, last-race fallout);
  `round: N` replaces the automatic next-race story, `news: [id prefixes]` hides news items a story already covers.

## Data tools (`tools/`)
- `build_data.py` (needs the Stat Lab season source), then `add_schedule.py` (session times from OpenF1) and `add_quali.py`.
- `build_race_detail.py`, `build_lab.py`, `build_duels.py`, `news_images.py` (news-site hosts are blocked here).
- `build_analysis.py 22 23`: race-weekend analysis from past editions (strategy, safety cars, temps) for the preview page.
- `build_practice.py 22`: practice best laps and long-run pace for a weekend (rerun after each session).
  Laps deleted for track limits (race control "CAR n (XXX) TIME m:ss.sss DELETED") are dropped, here and in weekend.js (v112).
- `build_pace.py [round]`: race pace (median clean lap) and tyre wear (stint slope vs the field) per race → pace.js (Season tab).
- `build_alltime.py`: alltime.js for the More tab (~1 hour, resumable via tools/.alltime_cache.json; rerun after each season).
- `build_archive.py [year]`: past seasons for the Archive tab (slow: ~20 s per season, saves as it goes; add each new season once it ends).
- `add_news.py stories.json`: add news items (optional `short` = 2-line story label).
- APIs that work from the cloud environment: api.openf1.org, api.jolpi.ca, api.openverse.org.

## Rules the user set
- Stay on brand: app black background, Chakra Petch numbers, Archivo italic display, team colours. Keep it minimal and number-led.
- One number font everywhere (v78): every number uses Chakra Petch (`var(--num)`), as on the home result card. Give new numeric
  elements the `mono` or `num` class (the v78 block in styles.css forces Chakra on them). JetBrains Mono only for small uppercase labels.
- Never include the user's identity in requests to outside services.
- Wikipedia/Commons pages, Reddit and most news sites are blocked in the cloud environment.
