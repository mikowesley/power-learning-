# Power Up! — build progress

Live game: https://mikowesley.github.io/power-learning-/ (once GitHub Pages is turned on, see README)
Branches: work happens on `claude/electricity-learning-game-5h3tx4` and is pushed to **both** that branch and `main`, so the site updates whichever one GitHub Pages publishes from.

## How the code is organized
**Rule: new features go in their own module folder** (like `js/bench/` or `js/library/`), with only small hooks in existing screens.
- `index.html`: the app shell. Loads the styles and `js/main.js`.
- `css/`: styles split by area: `base.css` (bench colors, layout, buttons, cards, sheets, notes), `lessons.css` (map, lessons, quizzes, rewards), `games.css` (challenge boards and game pieces), `screens.css` (feed, power, lists, More screens, Show me/Skip helpers), `bench.css` (Workshop bench, jobs and tools), `library.css` (Library).
- `js/main.js`: router, top bar, tab bar, service worker.
- `js/core/`: shared engine room: save data (`store.js`), UI helpers (`ui.js`), line icons and the emoji filter (`icons.js`), sounds (`fx.js`), plain notes and shop tips (`mascot.js`; Sparky is retired), rewards, and the shared circuit solver (`circuit-engine.js`).
- `js/data/`: lesson content, glossary, feed cards, badges, shop items, appliance wattages.
- `js/games/`: the hands-on challenges inside lessons (`circuit.js` breadboard, battery, sorts, house, power, grid, business games) plus `assist.js` (Next / Show me / Skip).
- `js/screens/`: one file per screen (map, lesson, quiz, review, feed, power, daily, more, sandbox, onboard, workshop, library).
- `js/bench/`: the Workshop: `sim.js` (circuit solver and physics), `chem.js` (batteries), `parts.js` (parts catalog with US prices), `art.js` (part drawings), `board.js` (breadboard bench), `meter.js` (multimeter), `tools.js` (bench supply, sun panel), `handtools.js` (strippers, soldering, heat shrink, clamp meter, safety kit), `jobkit.js` (job engine and invoice), `jobs-a.js` + `jobs-b.js` (the 12 jobs), `dailyfix.js`, `freebench.js`.
- `js/battery/`: the bonus Battery stage (levels 20-22): `stage6.js` (lessons, pictures) and `games.js` (its 3 challenges).
- `js/math/`: optional Math cards: `data.js` (one card per level) and `screen.js` (More → Math cards, plus a sheet on the lesson finish screen).
- `js/fermi/`: the "Estimate it" daily puzzle: `data.js` (questions) and `game.js` (the orders-of-magnitude slider).
- `js/library/data.js`: all Library content (books, videos, 12-week plan). The Library screen is `js/screens/library.js`; it adds small cards to the map and the lesson finish screen.
- `tools/`: test and build scripts (not shipped to phones). `docs/`: screenshots for checks (not shipped).

## How this project works (for the next helper)
- Plain HTML/CSS/JavaScript, no build tools, no accounts, no server. Runs fully in the browser.
- Progress is saved in the browser's localStorage (key `powerup-save-v1`). Backup/restore code in Settings.
- Works offline through a service worker (`sw.js`). **After changing any file, run `node tools/build.cjs`** so `sw.js` gets a new version and file list. Otherwise phones keep the old version.
- Tests: start a server with `python3 -m http.server 8123`, then
  - `OUT=<folder> node tools/play.cjs` plays levels automatically (`LV=1,2,3,4` picks levels; `PRE='{"1":{"status":"done"}}'` pre-unlocks).
  - `OUT=<folder> node tools/tour.cjs` screenshots every screen (`DEV=laptop` for laptop size).

## Files
- `index.html` and `css/*.css`: app shell and styles (phone first).
- `js/main.js` — router, top bar (streak, rank, coins), tab bar, welcome-back bonus, install help, service worker.
- `js/core/` — `store.js` (save data, XP/ranks, streak with shields, spaced review), `ui.js` (helpers, glossary popups, sheets, toasts), `icons.js` (line icons, emoji → icon filter), `fx.js` (quiet sounds; confetti and bursts are switched off), `mascot.js` (plain notes + true shop tips), `rewards.js` (mystery boxes, missions, Snap builds).
- `js/data/` — `stage1.js`…`stage5.js` (lesson content), `levels.js` (level list + question bank), `glossary.js`, `feed.js`, `placement.js`, `shop.js`, `badges.js`, `visuals.js` (lesson pictures: labeled technical diagrams with real values).
- `js/games/` — `circuit.js` (real circuit simulator + drag-and-drop board), `basic.js` (battery stack, watt machine, swipe-sort), `house.js` (breaker game + House Lab), `extra.js` (combo, outlet, versus, bill, order), `index.js` (registry). `js/data/appliances.js` = appliance wattages.
- `tools/check.mjs` checks glossary links and quiz data: `node tools/check.mjs`.
- `js/screens/` — map, lesson, quiz, review, feed, power (house/plant), daily, more (notes, glossary, badges, missions, snaps, settings, ranks), sandbox, onboard (welcome + placement test).

## Done
- [x] Stage 1 (levels 1–4): lessons, hands-on challenges, quizzes, missions, Snap Circuits Jr. builds, cliffhanger.
- [x] Journey map with zoom ladder, Sparky mascot, glossary everywhere, notes + weekly recap.
- [x] Streak with shields, daily challenge, mystery boxes, rare badges, ranks, house upgrades, Sparky hats, Spark Feed.
- [x] Smart review (spaced repetition), mistake replay (alternate explanations), placement test.
- [x] Circuit Lab sandbox. Offline + installable (PWA).
- [x] Stage 2 (levels 5–8): outlet tap game + AC/DC sort, breaker-box wiring game, energy-hog versus + bill reading, safe/danger sort + pro safety order. House Lab sandbox. Plant unlocks after Stage 2.
- [x] Stage 3 (levels 9–13): generator crank, dam operator (real-time), solar installer, burn-or-not sort + power mix builder, grid battery trader. Snap builds for 9 and 11. Games live in `js/games/power.js`.
- [x] Stage 4 (levels 14–16): line-voltage game + plant-to-plug order, keep-the-grid-alive arcade (frequency dial, events), AI data center planner. City Grid Lab sandbox. Games in `js/games/grid.js`.
- [x] Stage 5 (levels 17–19): FERC-vs-state sort + rate case game, solar project payback planner + launch steps, final Solar Tycoon (8-year business sim with AI data center PPA). Tycoon replay in Sandbox after level 19. Games in `js/games/biz.js`.
- [x] Full play-through of all 19 levels tested automatically on a phone-size screen.

## Bug fixes (round 1)
- [x] Drag and drop on the circuit board works on phones: the tray isn't rebuilt mid-drag, drag listens on `window`, the floating part is always cleaned up (drop, cancel, lost capture, screen change), drops snap to the nearest free spot within 60% of the dot spacing with a yellow highlight, sideways swipes inside the tray still scroll it, and board taps fire on touch release so a quick tap right after a drag counts. "Tap a part, then tap a spot" is the hinted easy way. Test: `tools/dragtest.cjs` (real touch events, 390x844).
- [x] Fun facts: every level has 5-8 US facts (`facts` list). Each lesson card shows a different one; replays show unseen facts first (saved in `S.factsSeen`). `tools/check.mjs` fails on duplicates, facts of 30+ words, or a wrong count. Test: `tools/factstest.cjs`.
- [x] Placement test: 9 questions (3 each for Stages 1-3), believable wrong answers, all 3 right needed to skip a stage, can never skip Stages 4-5. Old saves that had skipped levels 14-19 get those levels reopened. Test: `tools/placementtest.cjs`.
- [x] Map greeting/counter: "finished the whole journey" only when all 19 are done; otherwise "You tested out of N levels. Next up: ..." and "4 done · 8 skipped".
- [x] All 76 lesson quiz questions now use believable misconceptions as wrong answers (no joke options).
- [x] "Think of it like this" uses 💭 by default; cards can set their own emoji with `ce` (🚰 for water comparisons). Swipe-sort area has `overflow-x: hidden`. Daily conductor text fixed for aluminum and glass.
- Test tools now default to a 390x844 phone screen (`DEV=laptop` for laptop).

## Bug fixes (round 2): nobody gets stuck in a challenge
- [x] Shared helper `js/games/assist.js`: `nextButton()` (big green Next that scrolls on screen the moment a step is done; the last one says "Next: the quiz!") and `helper()` ("💡 Show me" + "Skip this step" after 3 wrong tries, or after 40 seconds with no progress).
- [x] Every challenge type uses them: circuit, battery, watt machine, swipe-sort, outlet, versus, bill, order, breaker, crank, dam, solar, power mix, battery trader, power lines, grid arcade, data center, rate case, solar project, Solar Tycoon. Show me highlights or demonstrates the answer (glowing spot/button/line, or an autopilot run for the dam and grid games).
- [x] Lesson 1 "break the loop": no fake dashed "wires" when there's nothing to place, a clear message when tapping an empty spot, a hint if a removed wire wasn't in the bulb's loop, and "The loop is broken, so electrons stop flowing!" with the Next button right away. Circuit tasks have a `solution` list in the stage data for Show me.
- [x] Circuit boards that are full but wrong (all parts used) show Show me/Skip right away.
- [x] Router race fixed: quickly switching screens no longer leaves the old screen's content on the page.
- [x] `tools/check.mjs` now also syntax-checks every JS file.
- Tests: `tools/stucktest.cjs` (wrong tries → Show me/Skip → Next on screen, for every challenge; `ONLY=circuit,battery,watts,house,stage3,stage45` picks groups) and `tools/play.cjs` now fails if any Next button is off screen.

## Content round 3
- [x] Spark Feed: 15 more cards for Stages 3-5 (56 total).
- [x] Daily challenge: 4 new puzzle types unlocked by progress: Battery Trader (level 13+), Homes Powered (12+), Line Loss Lab (15+), Payback Pro (19). Fixed an old bug where "Battery Tower" could show a "NaN V" answer. Test: `tools/dailytest.cjs` checks 400 days of puzzles.

## Workshop 2.0: a real electronics bench (Dec 2026)
Mike's request: the Workshop felt like a cartoon and too simple. Rebuild it as a real repair/install bench: real-looking parts, real tools, real numbers, real mistakes, customer jobs.

### Inventory before the rebuild (what the old Workshop had)
- **16 builds** (`js/workshop/builds*.js`, `repair.js`, `string.js`): 1 Flashlight + meter lesson, 2 Holiday lights, 3 Broken lamp, 4 LED board, 5 Lemon/coin batteries, 6 Phone repair shop, 7 Electromagnet, 8 Motor & generator, 9 Wind turbine, 10 Water wheel, 11 Solar panel, 12 Charge controller, 13 Off-grid cabin, 14 House circuit safety, 15 Grid tycoon, 16 AI data center quote. Plus Sandbox and Daily Fix.
- **Tools:** one simple multimeter (V/A/Ω buttons, no dial, no probes, no fuse), POWER ON button, Show me/Skip helper.
- **Visuals:** emoji parts on a brown cartoon grid (`bench.js`), mascot speech bubbles, confetti, star rows, a cartoon share card, candy-colored meter.
- **Physics:** `js/core/circuit-engine.js` (simple series/parallel solver with on/off LED states; no internal resistance curves, no capacitors, no heat, no batteries running down). Shared with the lesson breadboard.
- **Broken or weak spots found:** current could be "measured" without breaking the circuit (no series rule, no fuse); LEDs never burned out from too much current over time, only on/off; batteries never ran down; wire size never mattered on the bench; the meter had no AC volts or continuity beep; solar was a fixed number, not sun angle. Duplicated: 3 separate "lab" readout widgets (`lab.js`, `bench.js`, `repair.js`) and 2 parts tables (`workshop/parts.js` vs the lesson board's).

### Plan (each stage committed and pushed, game working the whole time, saves kept)
- [x] **Stage 1 Real look:** new `js/bench/` module. Dark anti-static mat, top-down light, detailed SVG parts (400-point breadboard with rails, resistors with correct color bands, LEDs with long/short legs, electrolytic caps with stripe, AA/9 V/18650 cells, switch, button, buzzer, motor, mini solar panel, jumper wires with stripped ends). Bench view / Schematic view toggle (real IEC/ANSI symbols). No emoji, mascot or confetti inside the Workshop.
- [x] **Stage 2 Real physics:** nodal analysis solver (Kirchhoff's current law at every node, Ohm's law on every branch, LEDs/diodes, capacitors over time, motors with back-EMF). Part limits with heat: LED burnout + smoke, resistor browning, battery heating and wire glow on a short, capacitor venting. Batteries with internal resistance and real discharge curves (alkaline, 9 V, Li-ion, LiFePO4, lead-acid). Solar from real sun angle, clouds and time of day for a real US city; wind power from the cube of wind speed. Real units everywhere.
- [x] **Stage 3 Real tools:** digital multimeter with a rotary dial (V⎓, V~, Ω, continuity/diode, mA, 10 A), 3 jacks, red/black probes you drag. Wrong jack or measuring current across a source blows the fuse (and costs a replacement). Wire strippers (AWG notches), soldering iron (good vs cold joint), heat shrink, bench power supply with voltage and current-limit knobs (CV/CC), clamp meter. Safety: glasses, power off before changes, discharge capacitors, ESD strap. Skipping them costs points.
- [x] **Stage 4 Real jobs:** a job board replaces the build list. Each job: customer note, budget, parts with US prices, labor-time limit, a fix to verify with the meter, and a "what a real pro would do" note. Jobs: bench check-in, flickering flashlight, wire splice, car dome-light fade (capacitor), dead doorbell (AC), phone won't charge (cable vs port vs battery, real repair order), garage outlet keeps tripping, shed solar light kit, ranch wind turbine check, charging a lithium pack (CC/CV), off-grid cabin sizing, rooftop solar quote.
- [x] **Stage 5 Cleanup and test:** remove the old cartoon Workshop code, new `tools/workshoptest.cjs` that plays every job at 390×844, all suites green, PROGRESS updated, deployed.

**Stage 1+2 done (`js/bench/`):** `sim.js` (the solver), `chem.js` (battery curves), `parts.js` (catalog with US prices and color bands), `art.js` (SVG parts and schematic symbols), `board.js` (the bench: 30-row breadboard, tray, drawer, Bench/Schematic toggle, time fast-forward), `meter.js` (the DMM), `tools.js` (bench supply and sunlight panels), `freebench.js` (Workshop → "New: the electronics bench"). Tests: `tools/simtest.mjs` (17 physics checks against hand-worked numbers) and `tools/benchtest.cjs` (plays the bench at 390×844).
- Choices made (most realistic option):
  - Solver: modified nodal analysis with every part as a 2-terminal branch; LEDs and diodes are piecewise-linear (threshold + series resistance). *Real world:* a real LED follows the Shockley exponential curve; piecewise-linear is within a few percent at normal currents.
  - Heat: each part has a thermal resistance and time constant (resistor ¼ W ≈ 300 °C/W, browns above ~250 °C, burns ~420 °C). LED life is a damage counter above its 30 mA rating. *Real world:* real failure times vary a lot part to part.
  - Batteries: open-circuit voltage tables vs state of charge per chemistry plus internal resistance that rises as the cell empties (alkaline AA ≈ 0.15 Ω new, 9 V ≈ 1.5-2 Ω, 18650 ≈ 0.03-0.05 Ω).
  - Sun: real solar position (declination, hour angle), air mass (Meinel), panel tilt, clouds (clear 100% → overcast ~20%). *Real world:* ignores local time zones/daylight saving and haze.
  - Wind: P = ½·ρ·A·v³·Cp with Cp 0.30 (good small turbines reach 0.3-0.4; the physics limit, Betz, is 0.59), ρ 1.225 kg/m³, cut-in 3 m/s, cut-out 25 m/s.
  - A blown meter fuse costs money to replace on a job (mA $6, 10 A $9, real prices for F400mA/F10A 1000 V fuses); on the free bench it is free.

**Stage 3 done (`js/bench/handtools.js`, `meter.js`, `tools.js`):** wire strippers (AWG notches 10–22: smaller notch nicks the copper, much bigger doesn't cut, length target per job), soldering station (heat shrink sized 2:1 and slid on first, twist, iron temperature, 63/37 or lead-free, hold-to-heat then feed: cold / good / overheated joints), heat gun (shrink to 100%, too long scorches), clamp meter (whole cord reads 0, line splitter 1× and 10×), USB power meter (phone job), safety kit (glasses, ESD strap) checked at the moment you actually start working. Practice: Free bench → "Practice a splice". Safety issues cost the invoice's safety mark: no glasses/strap, changing a circuit with power on, pulling a charged capacitor, oversize breaker, overcharging lithium, wrong connection order.
- Choices made: a solder joint is good when the copper is at least 25 °C over the solder's melting point and heated under ~9 s at under 440 °C. *Real world:* the joint heating is a simple exponential curve; real joints depend on tip size, tinning and flux.

**Stage 4 done (`js/bench/jobkit.js`, `jobs-a.js`, `jobs-b.js`, `dailyfix.js`, `js/screens/workshop.js`):** the Workshop opens on a job board of 12 customer jobs (unlocked by Journey level and by finishing the job before). Each job: a work order (customer note, quote, parts budget, labor-time limit, what to bring), steps on the real bench, an "Ask the senior tech" hint (+3 min) and a skip, and an invoice with three marks: fix verified with the meter, safety clean, on time and under budget. Every invoice ends with "What a pro would do" and small "Real world" notes.
- Jobs: 1 Bench check-in · 2 Flickering flashlight (corroded spring: voltage drop under load) · 3 Garden light cable splice (strip, solder, heat shrink, continuity) · 4 Dome light fade (RC time constant, 1000 µF) · 5 Dead doorbell (16 V AC transformer, button, chime) · 6 Phone won't charge (cable / port lint / worn battery, picked at random; USB meter; ESD strap; the real repair order: cheapest likely cause first) · 7 Garage breaker keeps tripping (clamp meter, 15 A circuit, a bigger breaker is a fire risk) · 8 Shed solar kit (Denver in December, PWM controller, 10 A jack) · 9 Ranch wind turbine (1/7 power law, cube law, honest payback) · 10 Charge a lithium cell (CC/CV at 4.20 V; overcharge swells it) · 11 Off-grid cabin sizing (loads, panels, battery, controller, 8 AWG wire drop) · 12 Rooftop solar quote (strings from Voc in the cold, $/W, the 25D credit ended after 2025, payback).
- Consulting jobs (wind, cabin, rooftop) are verified by calculation against real logger or meter readings instead of probes.
- Prices are typical 2025-2026 US retail (hardware store / Digi-Key / Amazon) and labor is counted in minutes; the numbers are approximate and say so in the Real world notes.
- Daily Fix moved onto the real bench: one hidden fault a day (open LED, open resistor, broken wire, dead switch or reversed LED). Find it with the meter, +30 coins.
- Choices made: inside the Workshop a rank-up waits until you leave the bench, and badge toasts show without emoji (no cartoon pop-ups over the bench). With a battery on the bench, the Power button disconnects it; sunlight on a panel can't be switched off, so pulling a wire with only the panel live (about 1 A max) is treated like a covered panel. Finished jobs save to the phone immediately.

Save safety: `S.workshop.builds` (old build stars) stays in the save untouched and is shown as "Earlier builds"; badges stay earned. New fields get defaults: `S.workshop.jobs`, `S.workshop.meter`, `S.workshop.bench`.

**Stage 5 done:** the old cartoon Workshop is gone: `js/workshop/` (old bench, builds 1-16, lab widgets, phone repair, string lights; about 2,500 lines) and `css/workshop.css`. The lesson breadboard keeps its own small solver (`js/core/circuit-engine.js`). Inside the Workshop the top bar turns bench-gray, badge pop-ups show without emoji and rank-ups wait until you leave the bench. Tests: `tools/workshoptest.cjs` plays all 12 jobs through the screen at 390×844 and checks each gets 3/3 marks and fits the phone; `tools/benchtest.cjs` checks the bench and tools; `tools/simtest.mjs` checks the physics against hand calculations; `tools/savetest.cjs` loads old saves (with old builds and Daily Fix days) and opens a job, the free bench and the Daily Fix without losing a value.

## Code cleanup (no new features)
- [x] One shared circuit engine: `js/core/circuit-engine.js` (solver, `edgeEnds`, `allEdges`) is used by the lesson breadboard (`js/games/circuit.js`) and the Workshop (`bench.js`, `string.js`). Checked on 400 random circuits: same currents, brightness, pops and shorts as the old lesson solver.
  - Left unmerged on purpose: the two parts catalogs. The lesson board has one fixed size of each part (`BOARD_PARTS` in `circuit.js`, with its values in `ELEC`); the Workshop has many sizes with costs (now `js/bench/parts.js`). The two board UIs also stay separate: the lesson board has drag-and-drop and lesson goals, the Workshop bench has a parts bin, a multimeter and budgets.
  - Two different `money()` helpers stay too, because they format differently: cents for daily puzzles (`daily.js`) and $k/$M for the business games (`biz.js`). The Workshop's is in `js/workshop/parts.js`.
- [x] Styles split from one `css/app.css` into `base.css`, `lessons.css`, `games.css`, `screens.css` and `workshop.css` (same rules in the same order, so nothing looks different).
- [x] Removed:
  - duplicate circuit solver, `edgeEnds` and `allEdges` in `circuit.js` and `bench.js`; the `endsOf` copy in build 4;
  - 3 copies of `shuffle()` in the Workshop builds (now `shuffle` from `js/core/ui.js`); 3 copies of `goBtn()` (now in `js/workshop/lab.js`); 3 copies of the games' `nextBtn()` (now `stepNext()` in `js/games/assist.js`);
  - unused code: `levelState()` and `isLevelOpen()` in `store.js`, `sleep()` in `ui.js`, `registerGames()` in `games/index.js`, the Workshop "coming soon" placeholder;
  - 16 unused imports in `main.js`, `daily.js`, `review.js`, `onboard.js`, `more.js`, `biz.js`, `basic.js`, `grid.js`, `builds.js`;
  - a second `import` line from `ui.js` in `screens/workshop.js`. No leftover debug code was found (no `console.log` or `debugger` in the game).
- [x] `tools/check.mjs` now fails if two files export the same name.
- [x] Screenshot tour before and after the cleanup: `docs/cleanup-tour/before` and `docs/cleanup-tour/after` (20 screens each, compared pixel by pixel).

## Library (books & videos)
- [x] Content in `js/library/data.js`: 6 audiobooks in order, 5 "read on screen" picks, 15 videos by stage, and a 12-week plan.
- [x] Best-of-the-best list (Dec 2026): 6 audiobooks `p1`-`p6`: Faraday, Maxwell, and the Electromagnetic Field (Forbes & Mahon), Material World (Conway), Energy and Civilization (Smil), The Quest (Yergin), How to Avoid a Climate Disaster (Gates) and Elon Musk (Isaacson); books 5 and 6 say "Also in French on Audible". Pace: "About 1 hour a day at 1.25x finishes all 6 books in 12 weeks." 5 "read on screen" picks (added The Art of Electronics, Feynman Vol. II, MIT 10.626 notes). 15 videos: kept 6, added MIT 8.02, MIT 6.002, Stanford Energy Basics, Jancovici in English, Connecting Solar to the Grid, MIT 3.091 and its battery bonus lecture, Jeff Dahn, Tesla Battery Day (full event), with a new 🔋 Battery stage section. The 12-week plan follows it (p1 weeks 1-2, p2 3-4, p3 5-6, p4 7-8, p5 9, p6 10-12) and every video task points to a video that matches that week's levels. Old saves with old book ids (`b1`, `n1`-`n6`) or removed video ids load fine: those marks stay in the save but aren't shown or counted.
- [x] Cleanup pass (whole game, no gameplay change): one shared `levelDone()` in `js/core/store.js` (was copied or written out in 5 screens), one shared `svg()` picture helper (was copied in the battery stage), removed an unused helper in the Math cards and an unused `.btn.pink` style, and removed the old "battery stage coming soon" messages in the Library (that stage is built). `librarytest` and `savetest` now load a save with old book and video ids and check level progress and coins are kept; `librarytest` also checks every tab shows items and every link is a real https link. Bug fixed: `tools/play.cjs` used to print page errors but still pass; it now fails on any page error, and it also opens all 3 Library tabs and checks they show items with no empty links.
- [x] Screen `js/screens/library.js` (More → 📚 Books & videos), three tabs:
  - **Listening plan**: each book shows author, narrator and length (when known), why it fits and its levels. Buttons: 🎧 Listening, ✅ Finished (+50 coins, paid once), Open on Audible (new tab). A progress bar for the whole plan. Badges: 🎧 Bookworm (first book), 📚 Listening Plan Complete (all 6).
  - **Vidéos**: grouped by stage, FR/EN tag, why watch, linked levels, a Watched checkbox (+10 coins, paid once; 🎬 Video Buff badge at 5). The First Principles video is pinned at the top. Nothing is embedded: links open in a new tab.
  - **Mon plan**: 12 weekly checklists. Set a start date (or tap "Start today") and the current week moves to the top as "This week". Each task has a button to the level, book, video or Workshop.
- [x] Hooks: a "📚 Go deeper" card on every lesson's finish screen (plan week, book and videos, plus a button to that spot in the Library) and a "🎧 Now listening" card on the Journey map. Leaving a finish screen for the Library opens any waiting mystery box first, so it's never lost.
- [x] Saved in a new `library` field (books, videos, plan). Old saves get an empty one, so nothing is lost (`tools/savetest.cjs` now also loads a save with only part of the Library filled in).
- [x] Tests: `tools/librarytest.cjs` (marks a book and a video, sets a date, reloads, checks all saved, checks phone width). `tools/check.mjs` checks every Library item has a title, an https:// link and linked levels that exist. Levels 20-22 now exist (Battery stage), so every link is checked for real.

## First-principles layer
- [x] **Math cards** (`js/math/`): an optional card for all 22 levels with the real formula, a worked example using that lesson's numbers, and 2 number questions (answers accepted within 2%, a second try, then the answer is shown). +10 coins the first time. Badges: 🧮 Number Cruncher (first), 📐 Math Whiz (all). Open from More → 🧮 Math cards or the "Optional Math card" button on a lesson's finish screen (it opens in a pop-up, so the lesson isn't interrupted). Beginner lessons are unchanged. Saved in a new `math` field.
- [x] **Bonus stage 6: Batteries from first principles** (`js/battery/`), after Stage 5 on the map:
  - 20 Inside a cell: tap the layers in order (copper foil → graphite anode → separator → cathode → aluminum foil), pour the electrolyte, then which way ions move when charging and using it.
  - 21 Chemistries: NMC vs LFP vs sodium-ion, match the best chemistry to 6 jobs.
  - 22 What should a battery cost?: type today's metal prices (example prices are clearly marked "check today's price"), see raw-material $/kWh for NMC 811 or LFP, compare with a real pack price (BloombergNEF 2025: $108 average, LFP $81, NMC $128), then a slider game splitting "where does the rest of the cost come from?". A Source line is on screen.
  - 20 new glossary words, a 🔋 Battery Brain stage badge, and links to Book 5, Sadoway and Battery Day in the Library.
  - Old saves: nothing changes for players mid-journey. The journey counter still counts the 19 main levels, so anyone who already finished level 19 still sees "You finished the whole journey! 👑 19/19", plus an invite to the bonus stage (labeled "⭐ Bonus stage" on the map).
- [x] **"Estimate it"** (`js/fermi/`): a Fermi daily puzzle with 19 questions (3 a day). Slide on a scale where each mark is 10× bigger. Up to 3 points each: within 1.4× (3), 3× (2), 10× (1). It joins the daily rotation once level 7 is done.
- [x] **French terms**: every glossary word has a `fr:` term, shown in small italic under the English word (list and pop-up). Search also finds French words. The rest of the game stays in English. `tools/check.mjs` fails if a word has no French term.
- [x] Tests: `tools/fptest.cjs` (Math cards, Estimate it scoring, French terms, the bonus stage on the map). `tools/play.cjs` plays levels 20-22 and checks the Math card sheet. `check.mjs` checks every level has a Math card whose answers match their explanations.

## Whole game realism (Dec 2026)
The Workshop's realism now runs through the whole game.
- **Look:** dark bench colors everywhere, flat buttons and cards, thin line icons. No emoji: a small filter (`js/core/icons.js`) turns any emoji in content into a matching line icon, or removes it. Bouncy animations, confetti and the cartoon colors are gone. Sounds are single quiet beeps.
- **Sparky retired:** his tips are plain notes now. Jokes were replaced with true "Shop tip" lines. Hats are no longer handed out; any hats in a save are kept untouched.
- **Journey map** is a course outline: one panel per stage, one row per level.
- **Lesson pictures:** all 93 were redrawn as labeled diagrams, charts and instrument readouts with real numbers (for example: 120 V outlet → charger → about 4 V cell; current through the body with the 5 mA GFCI trip point; US grid battery growth by year from EIA). A small grey line under a picture says when a value is rounded or simplified.
- **Lesson circuits:** the breadboard in lessons uses the Workshop's drawings (2×AA pack, 2.5 V 0.3 A flashlight bulb, 5 mm red LED, 100 Ω resistor with real color bands, 1 A fuse, slide switch, hobby motor) on brass terminal posts. A meter line under the board shows the pack's real volts, amps and watts from the circuit solver.
- **Other games and screens:** crank generator, dam, solar tilt, power line, grid and price chart redrawn in the bench colors; My Power house and plant are line drawings (thermostat, power strip, EV with 240 V charger, control room, data center drawn instead of emoji).
- **Science fixes:** AC at 60 Hz is 60 full back-and-forth cycles a second (120 direction changes), not "flips 60 times"; the level 5 "DC" card was showing the data-center picture by mistake; travelers need plug adapters and, for some gadgets, a voltage converter.

## Next (ideas, nothing required)
- [ ] Battery stage: a 4th level on recycling (black mass, what gets recovered), and a sodium-ion option in the cost challenge once its prices are public.
- [ ] More "Estimate it" questions (it has 19 now; a new set of 3 is picked every day).
- [ ] Update the example metal prices and the BloombergNEF pack price each December (`js/battery/games.js`, `METALS` and `RECIPES`).
- [ ] Re-check money facts each year: electricity prices (EIA), solar costs (EnergySage/SEIA), federal tax credit rules (they changed in 2025: 25D ended after 2025; 48E solar/wind needs construction start by July 4, 2026 or in service by end of 2027).
- [ ] Optional: more Snap Circuits builds if a bigger kit (SC-300) is used.

## Questions for Mike
- Sparky is retired (no mascot, jokes or hats) because you asked for a real, non-cartoon game. Your old hats are still in your save. Want him back as an optional switch in Settings?
- The lesson breadboard keeps each bulb at its hot resistance (about 10 Ω) so the puzzles stay the same. A real filament is under 1 Ω cold, so real bulbs get a short surge when switched on. The Circuit Lab says this in a "Real world" note.
- Battery cost challenge: metal prices change daily, so the game uses clearly marked example prices (lithium carbonate $14/kg, nickel $15/kg, cobalt $40/kg, copper $11/kg...). You can type today's price into each box. Want me to update the examples on a schedule?
- The cost split of the "gap" (refining 35%, cell factory 25%, pack 25%, shipping & profit 15%) is a rough industry average, and the game says so. Real splits vary by company.
- Should the Math cards stay optional forever, or would you like a reminder after each level? Right now they're only a button on the finish screen and a More tile.
- Audible links go to the US store (audible.com). If one doesn't open the right book, tell me which and I'll fix the link.
- The plan gives The Quest (29 h) only weeks 7-8, as asked. That's about 1.7 hours a day at 1.25x those two weeks, more than the 1-hour pace. Want it spread over weeks 7-9 instead (and Gates moved to week 10)?
- Coins in the Library are on the honor system (+50 per finished book, +10 per watched video). Each is paid only once, even if you untick and tick again.
- Old Workshop builds don't turn into job stars (the jobs are different work). Your old build stars stay in the save and show under "Earlier builds", and the badges you earned stay. Want old builds to count toward the new jobs?
