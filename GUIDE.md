# Guide to Weather DX

Everything someone new needs to understand this app, find the right file and change it safely: a person, another AI model, or Claude Code on a desktop. It assumes you have this repository and nothing else.

**Keep it current. Any pull request that changes the app also updates this guide, in the same pull request.** Use this table to see which parts to check.

| You changed | Check these parts |
| --- | --- |
| A look's drawing or its colors | Make the widget's pictures again, see [12](#12-the-iphone-app-and-its-widgets) |
| A tab, a setting, a look, or words people see | [1](#1-the-app-in-two-minutes), [2](#2-where-to-make-a-change); for widgets [12](#12-the-iphone-app-and-its-widgets) |
| A file added, removed, renamed or split, or a function named here | [2](#2-where-to-make-a-change), [3](#3-how-the-code-fits-together), [4](#4-every-file-and-its-job) |
| Something saved on the device | [5](#5-what-is-saved-on-the-device) |
| An outside service | [6](#6-where-the-data-comes-from) |
| How a rating or a warning is decided | [7](#7-the-ratings) |
| You were caught out by something | [8](#8-traps-and-why), so the next person isn't |
| The way to add a look, a layer or a widget part | [9](#9-recipes) |
| Tests, builds, hosting or releases | [10](#10-run-test-and-take-pictures), [11](#11-publish-check-and-go-back), [12](#12-the-iphone-app-and-its-widgets) |
| The owner decided something, or a pull request opened or landed | [13](#13-what-the-owner-has-decided), [14](#14-not-tried-yet-and-open-work) |

Name files and functions here, never line numbers. This repository is public: no names, addresses, home places, keys or preview links, here or anywhere else in it. Describe a security weakness to the owner in private, not in this file.

Last checked in full against the code: December 24, 2026, with `wx-v44`. The parts that `wx-v49`, `wx-v50`, `wx-v53`, `wx-v54`, `wx-v58`, `wx-v59` and `wx-v60` changed were updated with them.

## 1. The app in two minutes

A free weather app for phones, also for people who fly drones. It opens fast, works without a signal, and has no accounts, ads or tracking. It is plain HTML, CSS and JavaScript with no build step and no framework: the files in this repository are the app.

Weather warnings and lightning nearby stand on top of every tab, the worst first, also when the forecast did not load. What could not be checked is said there too. In the US a backup forecast from the National Weather Service steps in when the usual one does not answer, and says that it is one.

**The four tabs**

| Tab | Address | What it shows |
| --- | --- | --- |
| Today | `#today` | Temperature, sky, the sun or moon on its arc, a sentence about rain, storms and ice with their hours and chance, tonight's low next to last night's, two drive times, hour by hour (seven measures), 10 days with inches of rain or snow, and tiles for wind, humidity, UV, air and more. The airport card, when it is switched on |
| Activities | `#acts` | Pick a day of 16. A headline (in a storm: stay inside, and until when), what to wear, a board of the day's hours with your sports, your week, everyday jobs, plans and linked calendars, a rain gauge for people who spray or name spots, allergies and air, daylight and night sky. Heat levels for sports, off until turned on |
| Drone | `#drone` | A rating for now (Good to fly, Use caution, Not recommended, or FAA approval needed) with reasons, the next good window with its day and the sunset in it, the nearest airport's report and forecast, wind at three heights, Part 107 limits, whether four weather models agree, an airspace map with a pin, flight restrictions (TFRs), a preflight checklist and flight records to save as a PDF. A pin more than a mile away gets its own weather |
| Radar | `#radar` | A full-screen map with six loops, 20 layers, a color key, a note with the time of the fronts and what did not load, and a panel with the forecast that pulls up |

The top bar has the place button (search and saved places, each with Delete), use my location, Settings and refresh, and on wider screens a button for saved places. **Settings** holds: Look (and its version, and the field for Plains), Widgets (their background and how they name the place, only in the iPhone app), Units and clock, Activities, Offline forecasts, Radar (follow the map, wind streaks or arrows), Drone (a size, a DJI model, or your own with its top wind, and Fly after sunset) and App (first tab, text size, motion, the airport card on Today, app icon). Heat rules are switched on in Activities.

**The looks**

| Look | `data-look` | Versions (`data-v`) | Drawn by |
| --- | --- | --- | --- |
| Sky (default) | `sky` | live, golden, twilight, aurora | `app.css`, colors from `sky()` in `app.js` |
| Flight chart | `chart` | sectional, ifr, tac, nightops | `scenes/chart-*.js` and `carto.js` |
| Topo map | `topo` | quad, desert, alpine, forest | `app.css` and the `contour-*.svg` files |
| Nautical chart | `sea` | harbor, admiralty, deep, arctic | `scenes/sea-*.js` and `carto.js` |
| Night vision | `night` | red, amber, green, dim | `app.css` and `stars.svg` |
| Flyway | `fly` | auto, dawn, day, night | `flyBuild()` in `art.js` |
| Frog valley | `frogd` | auto, dawn, day, night, photo | `frogBuild()` in `art.js`; `photo` shows the pictures in `bg/` and sets `data-look` to `frog` |
| Plains, Launch day, First chair, Above the clouds, Isobars | `plains`, `launch`, `chair`, `above`, `iso` | auto, dawn, day, night | One file each in `scenes/` |

The charts and the scenes in the last row follow the real weather, wind and sun. Everything drawn on them (places, frequencies, depths, pressure lines) is made up. The charts and Isobars carry a label that says so ("Drawn, not radar. Not for navigation"), and their storms are clouds in ink: no scene uses radar colors.

**Three ways people get it**

| | Website | Added to a Home Screen from the browser | iPhone app |
| --- | --- | --- | --- |
| From | Vercel and GitHub Pages | The same sites | A SideStore release, built from `ios/` |
| How the code knows | Neither class | Class `ios-app` on `<html>` (iPhones only) | Class `wxapp`, and `window.WXAPP` is true |
| Updates by | `sw.js`, when its `V` changes | The same | A new release in SideStore. `sw.js` is not used |
| Extra | | | Home and Lock Screen widgets, a background for them all in Settings, the phone's calendar, Google sign-in that lasts, icon change, map tiles that load while the map moves |

## 2. Where to make a change

Search for the name with `grep -n`; lines in this code are long.

| To change | Go to |
| --- | --- |
| Words or tiles on Today, or a new part there | `renderToday()` in `app.js` (`tile()` makes one tile). The wide layout has named areas under `.tcols` in `app.css`, so a new section needs one. For a line chart copy the drawing in `DO.models` (class `mch`); the hour strip is `hourStrip()` and `HM`, the table of all hours `hoursSheet()`, the arc `arc()`, `moon()` |
| Weather words and icons | `WC()` and `ART`, `wi()` in `app.js`. The widgets have their own words, see [12](#12-the-iphone-app-and-its-widgets) |
| Warnings and lightning on top of the tabs: order, words, advice | `danger.js`: `RANK`, `level()`, `DOIT`, `rows()`, `bolt()`, `gaps()`; see [7](#7-the-ratings). Where the full text of a warning breaks its lines is `flow()` |
| What a warning means for a sport, a plan or an everyday job | `means()` in `danger.js` |
| The sentence on Today, tonight's low, inches of rain and snow | `wetText()`, `nightLow()`, `fallen()` in `app.js` |
| Drive times | `drives.js`; how the roads look is `roads()` in `activities.js` |
| Heat levels for sports | `heat.js`. The levels are a published rule, linked in `RULE` |
| Spraying, still air, the rain gauge | `field.js`: `PICK` (limits), `hour()`, `still()`, `rain()` |
| The backup forecast, and what is said about values that are missing | `backup.js`; see [7](#7-the-ratings) |
| The drone rating | `fly()`, see [7](#7-the-ratings), then the [recipe](#a-change-to-the-drone-rating) |
| Drone models and wind limits | `DRONES`, `LIMS`, `limits()` in `app.js`; the menu is `select name="drone"` in `index.html`; allowed values are `SOK.drone` |
| The Drone tab's layout | `drawDrone()`, called through `renderDrone()`; model agreement is `modelData()`, `modelRow()`, `DO.models` |
| The drone's good hours: day, sunset, after dark | `windows.js` |
| The airport card (METAR, TAF, categories) | `airport.js` |
| Flight records | `record.js`; in the iPhone app the PDF goes through `share` in `WeatherDXApp.swift` |
| Named spots, the weather at the pin and the way back | `spots.js` |
| The two lists of places, and deleting one | `listLocs()` (place search, `#res`), `savedList()` (Saved places, `#svl`), `delBtn()`, `askRow()` in `app.js`. What goes with a place is `fcRemove()` and `fcForget()`; see [5](#5-what-is-saved-on-the-device) |
| Airspace layers and advice | `AIR`, `APT`, `checkPin()`, `drawAir()`, `initAir()` in `app.js`; what the airspace does to the rating is `airRate()` |
| Flight restrictions and stadium events | `tfr.js` for the check, map and words; `api/tfr.js` for how the FAA's list is read |
| The preflight checklist | The form `#chk` in `index.html`; saving is `CHK`, `chkGet`, `chkShow` in `app.js` |
| A sport or its limits | `S`, `GROUPS`, `P` (icons) in `activities.js` |
| Everyday jobs, clothes, pollen | `daily()`, `wear()`, `pollen()` and `seasons()` in `activities.js` |
| Plans and calendars | `items()`, `wxFor()`, `ctx()`, `plans()`, `calendar()` in `activities.js`; files are read by `calendar.js`, Google by `google.js`, event towns by `places.js` |
| A radar loop | `LOOPS` in `radar.js`, and its picture `loops/KEY.svg`: see [the pictures of the loops](#the-pictures-of-the-loops-and-layers) |
| The icon of a map layer | `IC` in `radar.js`, same place in the recipes |
| A radar layer | [Recipe](#a-new-layer-on-radar). Clouds, wind, air quality and hurricanes are older and live in `app.js` (`LY`, `clouds()`, `gridLoad()`, `trop()`) with drawing in `layers.js` |
| Fronts, highs and lows | `fronts.js`: `read()` for the text, `Signs` for the drawing, `note()`, `key()` and `at()` for the words. `fronts()` in `radar.js` puts them on the map |
| The note beside the color key | `note()`, `failed()` and `noteTap()` in `radar.js` |
| Base maps | `setBase()` in `app.js`; the buttons are in `sheetHTML()` in `radar.js` |
| Lightning | `lightning.js` finds the strikes, `lightning()` in `app.js` asks each minute, `sky()` in `danger.js` says what they mean, `drawStrikes()` puts them on the map |
| The Radar panel | `summary()`, `details()`, `next2()`, `afd()` in `radar.js`. In `afd()`, `T` finds the parts of the forecasters' text by their titles, `name()` puts a title in plain letters, `body()` finds paragraphs, lists, tables and labels, and `paras()` writes them |
| A setting | [Recipe](#a-new-setting) |
| A look, or a new one | The table in [1](#1-the-app-in-two-minutes), then the [recipe](#a-new-background-look) |
| Colors, spacing, type | `app.css` (sections have comment titles); each look's colors are variables under `html[data-look=…][data-v=…]`. The drawn scenes use `scenes.css` with `data-tone` |
| The (i) notes | `INFO` in `app.js` |
| Offline forecasts | `fcSave()`, `rebase()`, `showSaved()`, `net()`, `dlAll()` in `app.js` |
| What works offline | `SHELL` in `sw.js` |
| Place search | `$('q').oninput`, `setLoc()` in `app.js` |
| Finding where the person is, "Locating…", and what is said when that fails | `where.js`: `listen()` picks the position, `find()` runs a search, `go()` moves the app, `label()` and `note()` are the words in the place button, `tell()` the sheets. In the iPhone app the phone's side is `Geo` in `WeatherDXApp.swift` |
| What a widget calls the place | `Naming` in `Model.swift`, see [12](#12-the-iphone-app-and-its-widgets) |
| About, privacy, terms, sources | `about.html`, `privacy.html`, `terms.html`, `sources.html`, all styled by `legal.css` |
| App icons | `icons/`, the icon list in `index.html`, `setIcon()` in `boot.js`, `appIcon()` in `app.js`, `ios/scripts/icons.sh` and the icon names in `ios/project.yml` |
| Widgets | `ios/WeatherDXWidget/`, see [12](#12-the-iphone-app-and-its-widgets) |

## 3. How the code fits together

**Load order** (in `index.html`)

1. `boot.js`, in the head, at once: notes how the app was opened (`WXAPP`), puts the saved look on `<html>` before anything draws, and asks for the forecast early (`WXEARLY`).
2. `app.css`, `scenes.css`.
3. Deferred, in this order: `lib/suncalc.js`, `lightning.js`, `layers.js`, `tfr.js`, `fronts.js`, `radar.js`, `calendar.js`, `google.js`, `places.js`, `grid.js`, `danger.js`, `heat.js`, `field.js`, `drives.js`, `backup.js`, `spots.js`, `where.js`, `windows.js`, `record.js`, `app.js`, `airport.js`, `activities.js`, `start.js`.
4. Later, only when needed: Leaflet and satellite.js (`libs()` in `app.js`: after the first forecast, or when Drone or Radar opens), `art.js` (Flyway, Frog valley), and `scenes/kit.js` plus the one scene chosen.

There are no modules. Most files wrap themselves in a function and put one object on `window`. `app.js` does not, so its top-level names are shared with every file; the others read them only when a function runs, never while loading. Only `airport.js`, `activities.js` and `start.js`, which come after it, use them at once. A file that comes before `app.js` adds its buttons to `DO` and `FORM` inside a `DOMContentLoaded` listener.

| Object | From | Used for |
| --- | --- | --- |
| `GLM` | `lightning.js` (its `SATS` are weather satellites, not the `SATS` below) | `update(lat,lon)`, `near(lat,lon,minutes,until)`, `covers()`, `points(minutes)`, `newest()`, `sat()` |
| `WXL` | `layers.js` | Grids of points, wind streaks, air quality picture, hurricanes |
| `TFR` | `tfr.js` | `load()`, `state()`, `html(pin)`, `rate(pin)`, `hour(pin,time)`, `popup()`, `layer()`, `on(fn)` |
| `DGR` | `danger.js` | `load(place)`, `put()` (draw if something changed), `sky()` (lightning), `of(place)` (warnings there), `hour(place,from,to,sport)`, `inside()`, `risk()` |
| `FRN` | `fronts.js` | `load()`, `state()` (`wait`, `ok`, or `chart` when NOAA's forecast chart takes its place), `read(text)`, `draw(group)`, `at(map, place)` (what lies under a finger), `note()`, `key()`, `on(fn)` |
| `RX` | `radar.js` | The Radar tab: `init`, `start`, `data`, `shown`, `status`, `keys`, `keep` (each minute: what is old or failed is asked for again), `tap`, `setLoop` |
| `NG` | `grid.js` | `load(place)`: the National Weather Service's hourly grid, in the app's units; `row()` one value for each hour, `words()` the forecasters' words |
| `BK` | `backup.js` | `on()` (is the backup on screen), `get()`, `saved()`, and for gaps in any forecast `gone()`, `miss()`, `lost()`, `play()` |
| `DWIN` | `windows.js` | `next()` the next good window, `say()`, `light()` (day, twilight, night), `plan()` |
| `SPOTS` | `spots.js` | `list()`, `save()`, `keep()` (the only way onto the list of saved places, apart from a town picked for a plan), `forget()`, `whose()` and `far()` (is this weather the pin's), `card()` |
| `WHERE` | `where.js` | `find()` (somebody tapped), `auto()` (the app opened or came back), `busy()`, `label()`, `note()`, `picked()` and `forget()` (the place is no longer the phone's), `stop()`, and `T`, its waiting times |
| `AERO`, `REC` | `airport.js`, `record.js` | The airport card; flight records |
| `HEAT`, `FIELD`, `DRV` | `heat.js`, `field.js`, `drives.js` | Heat levels; spraying and rain gauge; drive times |
| `ICS`, `GCAL`, `PLC` | `calendar.js`, `google.js`, `places.js` | Calendar files, Google Calendar, event towns |
| `ACT` | `activities.js` | `render`, `rate`, `best`, `items`, `summary`, `uses(k)` (plans to come at a place), `leave(place)` (it was deleted) |
| `SCN` | `scenes/kit.js` | `reg(name, scene)`, `show()`, `off()`; drawing tools in `SCN.kit` |

**The shared state in `app.js`**

| Name | Holds |
| --- | --- |
| `W` | The forecast: `current`, `hourly` (lists), `daily` (lists), `timezone`, `utc_offset_seconds`, and `src: 'nws'` when it is the backup. Null until one loads. A value that did not arrive is null, never 0 |
| `I`, `T` | Index of this hour in `W.hourly` and of today in `W.daily` (yesterday is there too) |
| `AQ`, `KP`, `SATS` | Air quality and pollen, geomagnetic index, GPS satellites in view |
| `AL` | Warnings from the National Weather Service (NWS) for this place, sorted. Only `danger.js` fills it. Before you say "none", ask `DGR.of(loc).st`: an empty list may mean that nobody could check |
| `LT` | Lightning: `st` is `wait`, `ok`, `err`, `out` (no coverage here) or `na` (browser too old); `k` is the place as `fkey()`, `part` says that some files are missing. Ask `DGR.sky()`, not `LT`, whether it is safe |
| `OBS`, `AIRS`, `MOD` | The nearest airport's reading, the airspace at the pin, the four weather models |
| `loc`, `pin`, `map`, `amap` | The place, the drone pin, the Radar map, the airspace map. `START` is the place shown while nobody has picked one: `loc` in storage is empty then, and no list shows it |
| `MINE(k)` | Is this place (as `fkey()`) on screen, saved or in a plan to come? Warnings are asked for and kept for no other |
| `SET` | Settings, checked against `SOK`, defaults in `SDEF` |
| `SAVED`, `noFx` | Set while a saved forecast is on screen; while there is none at all |

**From opening to screen**

`start.js` calls `load()`. It shows a saved forecast at once if there is one (`showSaved`), then `fetchWx()` asks for the forecast, air quality and Kp together. With nothing on screen yet the forecast draws after 0.4 s, even if the others are slow. `tidy()` checks and converts it and turns it away when it has no temperature. If none comes, `BK.get()` tries the backup. `fcSave()` keeps it, and `renderAll()` draws Today, Activities and Drone. `RX.data()` updates the Radar panel. It repeats when the app comes back after 10 minutes, and every 10 minutes while it is open, unless something has the focus or a sheet is open.

Warnings and lightning don't wait for the forecast: `load()` starts them, and a timer in `start.js` keeps them fresh (lightning every minute, warnings every 2 minutes, or every minute while they fail). Only a missing connection counts as offline (`net()`); a forecast service that fails takes only the forecast away.

`show(tab)` switches tabs through the address hash. The Drone tab's own data (`droneData()`) and both maps start the first time their tab opens.

**Buttons and forms.** The page has no code in its HTML. A button says `data-do="name word word"` and a form `data-form="name"`; the functions are in `DO` and `FORM` in `app.js`. Activities uses `data-do="act name …"`, answered by `DOA` in `activities.js`. The shared sheet is `sheet(title, html, key)`.

**A change of look or setting** goes through `applySet()`: it sets `data-look`, `data-v`, `data-text` and the class `calm` on `<html>`, starts the right drawing (`scene()`, `art()`), then redraws. For the drawn looks, `WXTONE()` in `boot.js` adds `data-wx` (the weather), `data-p` (dawn, day or night) and `data-tone` (which set of colors).

## 4. Every file and its job

| File | Job |
| --- | --- |
| `index.html` | The page, the list of allowed addresses (Content-Security-Policy), all of Settings, the dialogs: `dlg` place search, `sv` saved places, `stg` Settings, `rxd` radar layers, `sht` the shared sheet, `infd` (i) notes |
| `boot.js` | Runs first: look before drawing, app or website, the forecast address `WXU()`, live map options `WXLIVE()`, icon links |
| `app.js` | Helpers, units, settings, forecast, saved forecasts, Today, Drone, airspace, base maps, older radar layers, tabs, places |
| `activities.js` | The Activities tab |
| `grid.js` | Reads the National Weather Service's hourly grid for a spot. Only asked when something needs it |
| `backup.js` | The backup forecast, made from that grid into the same shape as the usual one. Also what is said and rated when a value is missing from any forecast |
| `heat.js` | Heat rules for sports, by the forecast heat level (WBGT) and Georgia high schools' rule |
| `field.js` | Spraying by its own limits, still air (an inversion), the rain gauge |
| `drives.js` | Two drive times, a line for each on Today and a card on Activities |
| `spots.js` | Named spots, the forecast at the drone pin, the row on top that leads back (`#pinbar`) |
| `where.js` | Finds where the person is, from the phone's own position only, and says so while it looks |
| `windows.js` | The drone's good hours, daylight and after dark |
| `record.js` | Flight records and their PDF, made on the device |
| `airport.js` | The nearest airport's report and forecast: reads the codes, sorts them into the FAA's categories, draws the card |
| `danger.js` | Warnings and lightning: loading, keeping, order, the block on top of every tab (`#dgr`), and what each one means for an hour, a sport or a job |
| `calendar.js` | Reads .ics files, and .zip files of them, on the device, with limits on size and count |
| `google.js` | Google Calendar, read only. Its client IDs are public by design |
| `places.js` | Finds the town in an event's location. Only the town or ZIP code is sent |
| `radar.js` | The Radar tab: loops, layers, panel, follow the map |
| `fronts.js` | The map of fronts: reads the Weather Prediction Center's text and draws it |
| `layers.js` | Grid requests (`gridFor()`, points on a fixed net that are kept for 20 minutes, so a drag asks for few new ones), wind streaks, air quality picture, hurricanes |
| `lightning.js` | Reads NOAA's satellite lightning files in the browser, a few KB of each |
| `tfr.js` | The flight restriction list: loading, checking, map, words |
| `api/tfr.js` | A Vercel function that joins the FAA's shapes, list and notices into one answer. No keys, nothing about the person |
| `art.js` | The Flyway and Frog valley drawings |
| `start.js` | Runs last: updates, refresh times, starts everything |
| `sw.js` | The offline copy and app updates |
| `app.css`, `scenes.css`, `legal.css` | Styles: the app, the drawn scenes and charts, the four text pages |
| `scenes/kit.js` | What all scenes share: weather and sun (`state()`), screen size (`layout()`), sky, clouds, rain, snow, fog, lightning, movement, tinted pictures, and the label that says a picture is drawn (`NOTE`) |
| `scenes/carto.js` | What the eight charts share: land, contour lines, lettering, wind barbs, weather signs, thunderclouds (`thunder()`), and moving down under warnings (`pushed()`) |
| `scenes/*.js`, `scenes/*.webp` | One file per scene or chart. Pictures are gray and get their colors in the browser |
| `loops/*.svg` | One drawn picture for each loop on Radar, for its card in Layers and for the bar on the map |
| `bg/`, `icons/`, `contour-*.svg`, `stars.svg`, root icons | Photos, app icons and patterns |
| `manifest.webmanifest`, `README.md`, `CLAUDE.md`, `AGENTS.md` | How the app looks when installed; the front page for people; pointers to this guide |
| `lib/` | Leaflet 1.9.4, SunCalc 1.9.0, satellite.js 4.1.4 and their licenses. Unchanged copies: don't edit |
| `about.html`, `privacy.html`, `terms.html`, `sources.html` | Text pages. They must stay true when the app changes |
| `desktop.html`, `mobile.html` | Old addresses that send people to the app |
| `vercel.json`, `.vercelignore` | Security headers on Vercel (GitHub Pages can't set any); keeps `tests/` and `ios/` off the site |
| `.github/workflows/tests.yml`, `ios.yml` | Tests on every push; the iPhone build on every push that changes more than .md files, and the release from `main` |
| `ios/` | The iPhone app and widgets |
| `tests/` | The tests. The only place with packages |

## 5. What is saved on the device

Nearly all of it goes through `store(key, value)` in `app.js`, which is `localStorage`. There is no server that keeps any of it. Whatever is read back is checked, because it may be old or damaged. If you change a form, keep reading the old one.

| Key | What |
| --- | --- |
| `set` | Settings |
| `loc`, `locs` | The place on screen (empty until one is picked, and after the last one was deleted: the app then shows Los Angeles), saved places. A named spot is one with `s: 1` |
| `pinat`, `gpk` | Where the pin's weather leads back to; which saved places came from the phone's own location |
| `me` | The place that came from the phone's position, as `fkey()`, and when the phone last said so; 0 once somebody picked or deleted a place by hand. Only that place moves along with the person |
| `fc`, `fcb`, `fcx` | Saved forecasts, for 20 places and the one on screen; backup forecasts; places that did not fit on a full phone |
| `fp`, `fw` | Last time of day and kind of weather, so the next start opens in the right colors |
| `al` | Warnings for up to 8 places, for 2 days, so they show with no signal |
| `drone`, `chk`, `recs` | Your own drone; checklist ticks, for 12 hours; flight records, up to 60 |
| `taf` | Which airports have a forecast, for a week |
| `drives`, `spray`, `gauge` | Drive times; the person's spraying limits; the rain gauge, for an hour |
| `pt`, `stn`, `gpsTle`, `stTle`, `ltg` | What the NWS knows of a point, and airports nearby (30 days), satellite orbits (6 hours), recent lightning (its middle is rounded to half a degree) |
| `bm`, `lyr`, `ov`, `loop`, `ltOn`, `hm` | Base map, older layers, newer layers, loop, lightning on the map, the hour strip's measure |
| `act`, `plans`, `cal` | Sports, allergies and heat rules, plans, linked calendars with their events |
| `plc`, `pfc`, `norm` | Towns found for events, their forecasts (8), usual temperatures |
| `gcal-go`, and `gcal` in `sessionStorage` | A Google sign-in under way; the website's one hour of access |

**When a place is deleted** (`fcRemove()`), everything above that is kept under it goes: `locs`, `loc`, `pinat`, `gpk`, `me`, `fc`, `fcb`, `fcx`, `al`, `pt`, `stn`, `gauge`, `pfc`, `norm`. A new thing that is saved for a place has to be added there, and to the test "everything that was kept for the place goes with it". Two things stay. A plan has its own copy of its place, so it goes on with its forecast and warnings, and what it needs goes when the plan is deleted, moved or over (`left()` in `activities.js`). A flight record keeps the spot it was made at. When the place on screen is deleted, the app goes back to where the pin came from, else to the newest saved place, else to `START`.

**Saved places stay on the device.** No request carries the name of a place or a plan. Weather services get the coordinates, because they can't answer without them, rounded to 3 decimals (about 100 meters) or 2; only the FAA's airspace services get the exact pin. The service worker keeps nothing but the app's own files. In the iPhone app, `LocalOnly.swift` leaves the web view's storage out of iCloud and computer backups, so settings, plans and records don't come along to a new phone either.

The widgets keep the look their button is on, the place and the forecast (every hour of 10 days, for when there is no connection) in the widget's own storage; a theme picked with a long press is kept by the phone. From the app they take what was picked for them in its Settings, a background and a way to name the place, in `widget.json` in a folder the two share. They don't follow the app's own look by themselves, and show the phone's own location, never a saved place.

## 6. Where the data comes from

All are free and need no key. Each address must be in the policy at the top of `index.html`, and each service has to accept requests from other websites and from the iPhone app, whose pages come from `wxapp://localhost`.

| Service | Used for, and where | Units and quirks | When it fails |
| --- | --- | --- | --- |
| `api.open-meteo.com` | The forecast (`WXU`, `fetchWx`); map grids (`gLoad` in `radar.js`, `fetchGrid` in `layers.js`); four models (`modelData`); next 2 hours of rain (`next2`) | Asked in °F, mph and inches, 16 days and yesterday. **Visibility and snow depth then come in feet**; `tidy()` makes them meters. Pressure is in hPa. The last day or two can come without rain, snow depth or a kind of weather. Several points in one request return a list. Non-commercial use, with a daily limit per network | The saved forecast shows with its age. With none, the backup below in the US, elsewhere a message and a retry; over the limit it says so. Warnings and lightning go on |
| `air-quality-api.open-meteo.com` | Air quality, pollen (Europe only), 5 days | US air quality index | "Did not load", never "good" |
| `archive-api.open-meteo.com` | Usual temperatures for plans over 16 days away (`normal`) | Five past years | The plan shows without them |
| `geocoding-api.open-meteo.com` | Place search, event towns (`places.js`) | | Says the search did not load |
| `api.weather.gov` | Warnings (`ask` in `danger.js`), a point's time zone and airports (`nwsPoint`), the closest city for a widget (`nameCity`), nearest airport (`obsData`, and `airport.js` for its report and forecast), forecaster notes (`afd`), the map of fronts (`fronts.js`: product `COD`, place `SUS`), the hourly grid (`grid.js`) for the backup forecast and heat levels | US only: `inNWS()` keeps most other places from being sent, and a 404 for a point means not in the US. Readings are in meters | Warnings: "could not be checked" on top of every tab, the last known ones stay until they end, and the drone is not green. Airport: the forecast is used, and the card says so. Grid: no backup, and heat levels are "not known" |
| `services.swpc.noaa.gov` | Kp index | Rows were lists, now objects; both are read | "Unavailable" |
| `noaa-goes19` and `noaa-goes18` on `s3.amazonaws.com` | Lightning (`lightning.js`) | East and West satellites, the Americas only. The buckets change when NOAA swaps satellites: see `SATS` | "Could not be checked". Strikes that were close when the data stopped keep counting for up to 2 hours |
| `weather-dx.vercel.app/api/tfr` | Flight restrictions (`tfr.js`) | Our own function. Cached 2 minutes. About a third of notices have no shape and are only listed | See the TFR rules in [7](#7-the-ratings) |
| `tfr.faa.gov` | The FAA's own picture of the TFR areas, only when the list above is missing, old or incomplete (`layer()` in `tfr.js`) | A picture can't be checked for the pin | The words say TFRs could not be checked |
| `services1`, `services6.arcgis.com`, `tiles.arcgis.com` | FAA airspace, LAANC grid, airports, stadium events, sectional chart; park boundaries | US only. Shared servers, sometimes busy | Says which part is missing. An empty answer is never worded as permission |
| `api.librewxr.net` | Radar and satellite pictures | The answer names a host and paths; both are checked (`okHost`, `okPath`) | "Did not load" |
| `mesonet.agron.iastate.edu` | NWS mosaic, HRRR radar forecast, hail; the rain gauge (`rain()` in `field.js`); a copy of the text for the fronts (`fronts.js`), only when the NWS has none | US; the rain gauge the lower 48 states. It fills hours to come with a forecast, so only hours that are over count | "Did not load". A total with a gap says "at least" |
| `mapservices.weather.noaa.gov` | Alert areas, storm outlook, discussions (`SVC` in `radar.js`), the forecast chart of fronts when `fronts.js` has no map, hurricanes (`layers.js`) | One picture for the whole view and a margin, in the screen's sharpness up to 3,000 px. Alerts are asked for again after 5 minutes, the rest after 10 | The note on the map says which did not load, with Try again; it also tries by itself each minute |
| `earthquake.usgs.gov`, `api.avalanche.org`, `services3` and `services5.arcgis.com` | Earthquakes, avalanche danger, wildfires, drought | | "Did not load" |
| `celestrak.org` | GPS and space station orbits | Asks apps not to fetch often, so answers are kept 6 hours | "Unavailable" |
| `server.arcgisonline.com`, `tile.openstreetmap.org` | Base maps | OpenStreetMap has a usage policy | Esri's map takes over after 3 failed tiles |
| `nominatim.openstreetmap.org` | Name of your spot (`town()` in `spots.js`), and the closest city on a widget that is set to it (`nameCity()` in `Model.swift`) | Position rounded to 3 decimals, on the widget to 2 | "My location"; on the widget "Current location" |
| `www.googleapis.com/calendar/v3`, `oauth2.googleapis.com` | Google Calendar, and ending its access | Read only. The website's access lasts an hour | Asks to sign in again |

What each one is told about the person is in `privacy.html`; credits are in `sources.html`.

### The fronts

The Weather Prediction Center draws a new map every 3 hours, for 00, 03, 06 … UTC, and sends it as text (CODSUS) about an hour and a half later. `fronts.js` shows it with its time. A map over 7 hours old is called late. One over 12 hours old is not shown: NOAA's forecast chart takes its place, and the words say that it is a forecast and for about when (it comes out at 10 and 22 UTC, for 12 and 24 UTC).

The text comes twice for each map: `ASUS02` with tenths of a degree, which is taken when it is there, and `ASUS01` with whole degrees. Triangles and half circles go on the left of a line as its points are listed. On a stationary front the half circles go on the right.

Rain (z 7) lies over NOAA's shading (z 6), so a warning's color never hides the storm in it. A loop that covers the whole map, satellite or temperature, has `z: 5` and lies under it.

## 7. The ratings

Levels everywhere: 0 good, 1 caution (or fair), 2 not recommended (or poor).

**Danger comes first.** `danger.js` keeps three rules: silence is never an all clear, a danger that was there when the data stopped stays until newer data says otherwise (lightning for 2 hours at most), and a warning counts from its start to its end, for its own place. `sky()` gives lightning as 2 (within 10 miles in the last 30 minutes), 1 (within 30 miles in the last 10) or 0, with a `st` that says whether anybody looked. `hour()` gives what is on during one hour for a sport or job, through the lists in `means()`: `STORM`, `HARSH`, `SOME` and the ones for water, trails, fire and snow. `inside()` and `hard()` decide when Activities says to stay inside.

**A value that did not arrive** is null all the way from `tidy()` to the screen. On screen it is "Unknown" or a dash (`deg()`, `spd()`, `spdU()` and `pct()` do that for null). In a rating it is a caution with the words "The forecast came without …", never a zero: `fly()` looks for its own gaps, and `BK.play()` and `BK.gone()` do it for sports, the road and everyday jobs. The backup forecast never has wind higher up, UV, pressure or snow on the ground, so with it no drone hour is green.

**Drone.** `fly(x, limits)` in `app.js` rates the weather of one moment and returns `{st, why, base, ceil}`. It sees only what it is handed in `x`:

| In `x` | What |
| --- | --- |
| `ws`, `g`, `w120` | Wind at 33 ft, gusts, wind at 400 ft, in mph |
| `vis` | Visibility in **miles** |
| `precip`, `pop` | Rain this hour in inches, chance in % |
| `temp`, `dew` | °F |
| `base`, `few`, `hid` | From an airport: cloud base in feet (1e6 for none), height of a few clouds, cloud seen without a height |
| `lowC`, `solid` | From the forecast: low cloud in %, and whether it covers the sky (80%) |
| `code`, `day` | Weather code, and 1 for daylight |
| `miss` | What the backup forecast leaves out, in words. Without it `fly()` lists the gaps itself |

| Rating | When |
| --- | --- |
| Not recommended | Wind over the drone's upper limits; visibility under 3 miles (the Part 107 minimum); cloud at 500 ft or lower (heights are rounded to 100 ft first); thunderstorms with a 25% chance or more, or with rain; freezing rain or drizzle; under 14 or over 104 °F |
| Caution | Wind over the lower limits; cloud under 900 ft, or of unknown height; rain, or a 60% chance; snow; a thunderstorm that is only possible; anything in the table above that is missing, unless an airport measured it |
| A reason in words only | Under 41 °F; after sunset; dew point within 3 °F of the temperature |

Without a measured cloud base it is an estimate, 227 ft per °F between temperature and dew point, counted when low cloud is 30% or more. Under 60% such an estimate gives caution at most.

**Who fills in `x`.** A new value has to be added in each of these.

1. `flyAt(k, sky)`: one forecast hour, with null for what is missing (`lowAt()`, `visAt()`). `skyAt(k)` hands it the airport's cloud and visibility, which count for now and, for low cloud, some hours on.
2. `drawDrone()`: calls `flyAt` for now, and puts the current values over the hour's. Only for values that Open-Meteo gives under `current`.
3. `rate()` in `activities.js`: uses `flyAt` for the place on screen, but fills in its own `x` for plans in other places. Those can come from the full forecast or from a smaller saved copy that holds only the values in `PF`, rounded, so add it there too (older copies are then dropped by themselves). It also leaves out reasons with the words sunset, condensation or batteries, so don't use those words for a reason that matters.
4. `windSt()` hands over a made-up calm day, to rate the wind alone for the weather models.

**What is added to the weather**

| Where | Adds |
| --- | --- |
| The card, in `drawDrone()` | Warnings now (`warnAt`, list in `AIRW`), lightning (`boltAt`), TFRs (`TFR.rate`), airspace at the pin (`airRate`), a forecast over 3 hours old, an old airport reading of low cloud, and caution for warnings, TFRs or airspace that could not be checked. Lightning that could not be checked is a caution only when storms are possible (`risk()` in `danger.js`), and a missing airport reading is only said. While something is still loading it says Checking |
| The hour bars, and "Every hour" on Today, through `flyHour()` | Warnings, lightning and TFRs in that hour. Not the airspace, and not what could not be checked: a line under the bars says so. The bar for now also counts the age of the forecast |
| "Drone flying" on Activities, through `danger()` in `activities.js` | The same, and fair when warnings or TFRs could not be checked, and the airspace where it rules flying out. Bad air counts here and not on the Drone tab. After dark it is fair at best |

**The next good window** is `DWIN.next()`: hours that are green, cut at sunrise and sunset to the minute unless Fly after sunset is on. A window always names its day. A pin over a mile from the place on screen moves the app's weather there; until that has loaded, `SPOTS.whose()` keeps the card from being green.

**The airport card** gives a category (VFR to LIFR) only when it has both cloud and visibility, and shows the raw line first. A word it can't read leaves the forecast as raw text.

A self-check of `fly()` runs each time the app loads and prints to the console if a limit no longer holds.

**TFRs.** `TFR.state()` is `ok`, `part`, `old` (over 30 minutes), `none` or `wait`. Only `ok` may read as clear. Stadium events are a list of their own (`seaOK()`): when it fails, a line under the pin says so and the rating stays. A notice with no readable times counts as in effect. The words say what covers the pin and link to the notice, never that a flight is legal.

**Sports.** `rate(id, forecast, hour)` in `activities.js` starts with `danger()` (warnings and lightning), storms and bad air, then uses the row in `S`: `t` feels-like limits, `w` wind, `g` gusts, `r` rain, `wet` hours to dry, `d` dark, `sn` snow, and a few more, explained above the table. `best()` finds the longest good stretch.

**Heat rules** (`heat.js`), when they are on, take the forecast heat level (WBGT) from the National Weather Service's grid and can only lower a rating. The levels, breaks and gear are the Georgia High School Association's. With no number for an hour that is said, and the ordinary limits stay.

**Spraying** (`field.js`) replaces the usual sport limits: wind from 3 to 10 mph, no inversion, no rain expected for 48 hours, and from 1 hour after sunrise to 2 hours before sunset. Those are the EPA's for dicamba, the person can change them, and the sheet says that the label comes first.

## 8. Traps, and why

| Rule | Why |
| --- | --- |
| Raise `V` in `sw.js` when any file in `SHELL` changes, and always to a new, higher number | Installed apps open from their saved copy, and a new `V` is what makes them load the new files and reload. `refresh()` in `sw.js` catches a forgotten one, but only for the next start. The tests stop it before that |
| Add a new script, style or scene to `SHELL` | Without it the app won't open offline |
| A new outside address goes in the policy in `index.html` | The browser refuses anything not on the list. The app then says "did not load", as if the service were down; only the console, and `a.errors` in the tests, name the policy |
| No inline scripts, no `onclick`, no `eval`, no code from other sites | The same policy refuses them. Inline styles are allowed |
| Treat every answer from outside as hostile: check its shape, make numbers numbers, put text through `esc()` | It is the only thing between a bad answer and the page |
| A warning's text goes through `flow()` in `danger.js` before it is shown. Don't show it as it came, and don't join every line either. Change `meant()` only with real texts of several kinds: the test "a warning's text fills the width" has eight | The weather service breaks its lines after 58 to 69 letters. Up to and including `wx-v54` those breaks stayed, so on a phone nearly every sentence broke twice. Lists, tables of counties, names one under another and labels such as HAZARD need theirs |
| Missing or old data must never read as clear, good or safe. Say what is not known, and look out for values that quietly turn into 0 or a default on the way: `null < 3` and `null + 1` count null as 0 | People decide whether to fly or shelter by this |
| A picture from NOAA lies exactly where its `bbox` says. Work both out from the same pixels, as `PIC` in `radar.js` does | From December 15 to 24, 2026 the app asked NOAA for the wrong part of the world, so alert areas, the storm outlook, discussions and fronts were missing from the map, with no error. The tests answer with a blank dot, which hid it. "pictures from NOAA lie where they belong" now compares the area asked for with where the picture lies |
| Leaflet stacks a map's layers and buttons with numbers up to 1000, the tabs have 21. `isolation:isolate` on `.leaflet-container` in `app.css` keeps the map's numbers inside the map. Keep it, and give nothing else on a page a number above the tabs | Up to and including `wx-v54` the airspace map lay over the tabs. "the tabs stay above everything on the page" looks at every spot of the bar while each tab scrolls |
| The squares of the airspace map are one point larger than their places on a sharp screen (`snug()` in `initAir()`), and Leaflet's blending is off for them | On an iPhone they stood two of the screen's pixels apart when the map began between two pixels, and thin dark lines showed. Chrome, and WebKit on Linux, never draw those lines, so a picture from there proves nothing. The iPhone simulator does (`claude/map-lines-scratch`) |
| Never turn something by half a circle or more in one CSS animation. `arc()` in `app.js` turns the sun and the moon in two halves, one group inside the other | Safari and the iPhone app then don't know which way round is meant. Up to and including `wx-v58` the sun swept below the horizon, its trail above it, whenever the page opened after sunset, and the moon after moonset. Chrome and Firefox never show it. Playwright's WebKit on Linux does (`shots/wk.js` on `claude/sun-arc-scratch`) |
| A class name counts in the whole app, the drawings of Flyway and Frog valley included. Before you add a short one, look for it with `grep` in `art.js` too | `.sn` was both the scroll button and Flyway's snow, so hiding the button on phones hid the snow |
| Leave no part of the forecaster notes out. Offices title them in many ways: ".DISCUSSION...", ".SHORT TERM /Tonight through Friday/...", ".LONG TERM (MON-THU)...24/139 PM.". A line that only looks like a title stays in the part before it | Up to and including `wx-v54` only titles in plain capitals counted, so nearly every office lost its aviation part, and some the whole discussion. "no part is left out, however the office words its title" has the kinds seen in nine offices' texts |
| A map layer that did not load says so on the map, in the note beside the color key (`note()` in `radar.js`), not only in the key | An empty map looks like a clear one |
| Never guess where somebody is from their internet address, and never take the phone's first answer as it comes. `listen()` in `where.js` waits for a close one, leaves out any that was measured over a minute ago, and otherwise says that it found none | Up to and including `wx-v59` a phone that was slow or could not tell was answered with a city from `ipwho.is`. A phone's connection can come out in another state, so the app put people a whole ocean away, marked only "(approx.)" |
| In the iPhone app, trouble from Core Location other than "denied" can pass: a watch goes on, and only a single request hears of it | One request that failed indoors was enough for the wrong city |
| Only picking a place may add it to `locs`. A refresh, a download or a late answer never does | Until `wx-v50` each refresh put the place on screen back on the list, so it could not be deleted, and the list said nothing |
| Tell places apart by `fkey(place)`, never by name | Two places can have the same name, and a name can change after the data came |
| Convert units only where a value is shown: `deg()`, `spd()`, `spdU()`, `rainU()`. Pressure has no helper: it is in hPa, and `SET.pres` says whether to show it times 0.02953 as inHg | Every limit is in °F, mph and inches |
| Visibility: `W.current.visibility` and `W.hourly.visibility` are meters after `tidy()` | Open-Meteo sends feet when rain is asked in inches. Read as meters, 2 miles would look like more than 6, and fog would look safe to fly in |
| On the website, maps load only when they stop moving. Live loading is only for the iPhone app, through `WXLIVE()` and `WXPRUNE()` | Loading during a drag crashed Safari |
| Don't move, rename or protect `https://weather-dx.vercel.app/api/tfr` | GitHub Pages and every installed iPhone app read the TFR list from it. The FAA's server refuses other websites |
| A new site address must also be added at Google, under the web client's redirect addresses | Google sign-in refuses unknown ones |
| Leave App Check off in the Google project | SideStore can change the app's bundle ID, and sign-in would stop working |
| The two Google client IDs need to be used now and then | Google deletes one that goes unused for 6 months |
| Never use `.secondary` or dimming on the Lock Screen widgets | Over a photo it can't be read. Tell parts apart by size and weight |
| In scenes, move only `transform` and `opacity`, on elements of their own, never inside an svg; no svg filters | iPhones redraw the whole drawing each frame |
| No `Math.random()` in scenes, use `k.rnd(seed)`; no movement with Reduced motion | The picture must be the same on every redraw, and look finished when still |
| Set a look's color variables on `html` and also on `header, nav, main, footer, dialog`, as the blocks there do | Those five have the Sky look's colors set on themselves, so what is only on `html` never reaches them |
| Keep words that are only read aloud (`.sr`) out of a look's rules for paragraphs: `p:where(:not(.sr))` | One of them once made the page 619 px wide on a phone during a warning. A screenshot hides that; compare `innerWidth` with the phone's width |
| A card that loads its data only while its tab is open must also listen for `hashchange` | It is drawn before the tab opens, and would stay on "Loading…". Test it by coming from another tab |
| Drawn storms never use radar's greens, yellows and reds | People took them for radar |
| Look names live in both `boot.js` (`V`) and `app.js` (`SOK`) | `boot.js` runs before `app.js`. If they differ, the app opens in the wrong look |
| Don't write double curly brackets, or a curly bracket with a percent sign, in any .md file | GitHub Pages reads them as template code, and its build can fail |
| Test pictures use the made-up place Testville, Texas (40, -98) | A real place in a public picture says where someone lives |

## 9. Recipes

### A new background look

A drawn scene that follows the weather, like Plains. For a scene called `reef`:

1. `scenes/reef.js`. This small one works, and is a good start:

   ```
   (()=>{SCN.reg('reef',{async build(k,s,L){
    const {W,H,hz}=L; // units: 804 wide upright, 900 high wide; hz is the horizon
    const [sea,rock]=k.pick(s,{day:['#5bb8c4','#3f7f8f'],'day-storm':['#2f4a50','#1f343a'],dawn:['#a59cc0','#6a628c'],night:['#1d2c5e','#131d44']});
    const land=k.full(L,`<rect y="${hz}" width="${W}" height="${H-hz}" fill="${sea}"/><path d="M${W*.1} ${hz+60}l90 -70 110 70Z" fill="${rock}"/>`);
    return [await k.sky(s,L),k.bolts(s,L),land,s.w=='fog'?k.fog(s,L):null,k.fall(s,L)]; // back to front
   }})})();
   ```

   Weather is not automatic: `k.sky`, `k.bolts` (lightning), `k.fog` and `k.fall` (rain, snow) have to be in the list. What `s` holds is in the comments on `state()` in `scenes/kit.js`, `L` on `layout()`, and every tool in the list `K` near its end, with comments where each is made (`fly` and `anim` for things that move). `scenes/plains.js` is the full example without pictures, `chair.js` with pictures. `iso.js` draws its own sky, so don't start there. Put anything in the top 130 units through `k.top(layer, true)`, so it also shows behind the iPhone's clock.
2. `boot.js`: add it to `SCENES` and its versions to `V`.
3. `app.js`: add `vreef:'auto'` to `SDEF` and `vreef:SUNV` to `SOK`. `SOK.look` picks up `SCENES` by itself.
4. `index.html`: a radio in the look list with a sample (`<span class="pv reef">`), and a `<fieldset class="vg" data-for="reef">` with the versions (`name="vreef"`). Copy the ones for Plains whole: each needs its `<b>` and `<small>`, or Settings won't open.
5. `scenes.css`: the sample `.pv.reef`, its name in the `.pv:is(…) i` rule, the `.vg[data-for=reef]` rule, and one color block for each `data-tone`: dawn, day, grey, dusk, night, storm. Copy the six from `plains`; Isobars and Above the clouds need fewer.
6. `sw.js`: its name in the scenes list, and a new `V`. Pictures (`.webp`) stay out of the list: they are kept the first time they show.
7. `tests/app.test.js`: `SCENES`, the list under "the top of the screen", and the list under "accessibility rules".
8. `README.md`, the table of looks in part 1, and the comments that list the looks at the top of `scenes.css` and `scenes/kit.js`.

**What the tests don't notice:** a name missing from `V` in `boot.js` or from `index.html`, missing rain, snow, fog or lightning, and most weather by day. So pick the look and each version by hand in Settings, reload, and make the 14 pictures with the script in [10](#10-run-test-and-take-pictures). Something has to move when Motion is Full (the kit's clouds are enough), or a test waits for it in vain.

Limits that keep phones smooth: about 45 KB of code, pictures under 260 KB in all, under 900 elements, at most 14 moving layers. A picture is gray for light and clear for shape, and `k.tint()` colors it.

Words must stay readable over it: 4.5 to 1 contrast, 3 to 1 for the big temperature. The accessibility test can't judge words over a drawing, so look, or measure the picture. Keep the drawing quiet where Today's words lie. In the iPhone app (804 by 1,748 units) that is about y 280 to 610 (temperature, sky, feels like), 730 to 1140 (the arc and its labels) and 1250 to 1340 (the sentence). On the website they sit about 120 units higher, and the tabs cover the last 140. Look at 320 and 390 px, sideways and on a computer. The Home Screen widget shows saved pictures of the looks, so a new or changed one also needs its widget pictures, see [12](#12-the-iphone-app-and-its-widgets).

For a new **version of a chart**, add `scenes/chart-name.js` or `sea-name.js`, its colors in `app.css` under `[data-look=chart][data-v=name]`, and its name in `boot.js`, `SOK`, `index.html`, `sw.js` and `CHARTS` in the tests.

### A new layer on Radar

For a layer called `tide`, all in `radar.js` unless said:

1. `ODEF`: `tide:false`. This makes it saved and switchable.
2. `ROWS`: its key, name and short description, in one of the three groups. `IC`: its icon, see [below](#the-pictures-of-the-loops-and-layers).
3. The loader. Copy `fires()` for the area on screen, or `quakes()` for one list for the whole world. From `fires()` keep four things: the smallest zoom, the check that the answer has `features` (a map server can send an error that looks like an answer), the counter that drops late answers (`OD.fseq`; give yours its own name), and a word when the list was cut at its maximum. Start with `if(!vec('tide'))return;`, draw into `grp('tide')`, put every text through `esc()`, and end with `oKey('tide', …)`, which is the line in the map key. Say so when it did not load.
4. `apply()`: `if(o('tide'))tide();`. If it depends on the area, also `if(OV.tide)tide();` in the last `moveend` handler in `start()`.
5. For a picture layer from NOAA's map server instead, an entry in `SVC` (`every` is how long a picture stays good), one in `KEYS` that ends with `mark2()`, and its name in `NOTED` are enough in place of steps 3 and 4. To read it on a tap, give it `q` and add it to `tap()`, which asks for each such layer by name.
6. The address in the policy in `index.html` (`connect-src` for data, `img-src` for pictures), a row in `sources.html`, `privacy.html` if it learns the place (with the dates at the top of both), the list of sources at the top of `radar.js`, a new `V`, and parts 1 (the count) and 6 here.
7. Test it with `store: { ov: { tide: true } }` and `tab: 'radar'`; its words are in `#lkx`. Give it an answer in `tests/answers.js`, above the general rules at the end. Without one, most addresses get a 404, but anything on `arcgis.com` gets an empty list, and a path with `tile`, `wms` or `export` a one-dot picture. Check four things: points, none in view, did not load, and hostile text. For that, let the test choose the answer with a new field of its own on `w`, as `alerts` and `obs` do. `a.errors` must be empty: "did not load" also shows when step 6 was forgotten.

### The pictures of the loops and layers

They have to say what a choice shows before its name is read, in any weather and with no signal. So they are drawings, never live map pictures: those looked alike on a quiet day.

**Loops** (`loops/KEY.svg`, one for each key in `LOOPS`, drawn by `thumb()`):

- 320 by 80, loaded as a picture, with only its own shapes in it. The file test checks this.
- The bar on the map shows only the middle square (x 120 to 200) at 44 px, so the whole idea stands there, clear of the corners. Left and right the ground goes on, because cards are wider.
- Each has its own ground, so they differ at a glance. Loops that look ahead have the same white clock at the lower right of that square; radar now has none.
- Night vision takes every color away. Shape and lightness must be enough, and no large area may be near white.
- Rain is made up and may not look like a real map of a place. No rings of green, yellow and red: that read as a storm.
- A new loop also needs its key in the list of pictures in `sw.js`.

**Layers** (`IC`): one color, `currentColor`, in a box of 24, shown at 24 px on a light, a dark and a filled ground. No two may share a shape; a solid shape reads better than thin lines.

### A change to the drone rating

1. Ask the owner when a rule will turn many ordinary hours to caution.
2. `fly()` for the weather itself, or `drawDrone()` for something that is only known now.
3. A value that `fly()` doesn't get yet: add it everywhere listed under "Who fills in `x`" in [7](#7-the-ratings). Forget one and that place still says "Good to fly", and no test compares them. A value that did not arrive must not pass as a good one, so hand it on as null and add it to the list of gaps in `fly()`.
4. The self-check under `fly()`, the cases in `tests/app.test.js` ("the drone rating"), `INFO.p107` if its text no longer holds, `setDlim()` if wind limits change, and part 7 here.
5. Look at the Drone card, the hour bars, "Every hour" on Today, Drone flying on Activities, and a drone plan at another saved place.

It is safety information: when in doubt it gets stricter, and the reason is shown.

### A warning that should be treated differently

The NWS name of the warning is what everything goes by. Its place in the order is `level()` and `RANK` in `danger.js`, the advice under it `DOIT`, what it means for sports and jobs `means()` and its lists (cold and freeze for the garden are in `daily()`), whether Activities says to stay inside `SHELTER`, for a drone `AIRW` in `app.js`, and on the Lock Screen `Warnings.severe` in `ios/WeatherDXWidget/Model.swift`. Advice comes from weather.gov/safety, not from us. Test with `weather: { alerts: [{ event: 'Tornado Warning', onset, ends, headline, description, instruction }] }`.

### A new script file

A `<script defer>` in `index.html`, placed after what it needs, its name in `SHELL` in `sw.js` with a new `V`, and its name in the file check under "Package the .ipa" in `.github/workflows/ios.yml`. Wrap it like the others and put one object on `window`. Add it to parts 3 and 4 here and to the table in `README.md`.

### A new setting

1. `SDEF` (default) and `SOK` (allowed values) in `app.js`.
2. The radios in Settings in `index.html`, with the same `name`. Choices apply and save by themselves. Only radios and the drone menu do; a checkbox would need its own code. A new group is a `<details class="sg">` like the others.
3. Use `SET.name` where it matters. If it changes the page itself, set it in `applySet()`, and in `boot.js` if it must be there before the first draw.
4. `setSum()` if the group's summary should mention it.

### A new sport

In `activities.js`: one row in `S`, one icon in `P` with the same key, and the key in a group in `GROUPS`. Then a new `V`, and the lists in `means()` in `danger.js` if it happens on water, snow or trails.

`k` holds the words that match it in plans and calendar events. They are split at spaces and each word counts alone, so "snow shoe" would also catch "Snow day". The longest word wins, and between equals the sport higher up in `S`. `sn: 2` (needs snow) also shows a line about resorts in `sport()`. No test covers single sports, so open its sheet and look.

### Words or a value on a widget

See [12](#12-the-iphone-app-and-its-widgets).

### A new outside service

Policy in `index.html`, `sources.html` and `privacy.html` (with the date at the top of each), a check of its answer in code, its failure text, `tests/answers.js`, part 6 here. A service that needs a secret key, or refuses other websites, can't be asked from the page. It needs a function in `api/`, as the TFR list has. That exists only on Vercel, so GitHub Pages and the iPhone app must call it there.

## 10. Run, test and take pictures

You need Git, Node 20.10 or newer, Chrome, and Python or any other small web server. GitHub's `gh` tool, signed in to an account that may push here, saves time. No Mac: GitHub builds the iPhone app.

```
git clone https://github.com/Bubbyfishspla/Weather.git
cd Weather
python3 -m http.server 8000
```

Open http://localhost:8000. It uses live data. The offline copy only works on https. On Windows, Python is often `py` instead of `python3`, and the commands here are for Git Bash.

**Tests.** They open the app in Chrome with made-up weather and need no internet.

```
cd tests
npm ci --ignore-scripts
npm test
```

About a minute and a half. They and the script below use the installed Chrome. For another one, or Chromium, put `CHROME=/path/to/it` in front of `npm` or `node`. `files.test.js` checks the files (syntax, the offline list, the policy, `V` against `origin/main`, so fetch first, and that every look has its widget pictures). `app.test.js` checks every tab at 320 and 390 px, that nothing lies over the tabs, the forecaster notes, the drone rating and what stops a flight, forecasts with missing values, warnings and lightning, the backup forecast, the airport card, spots, finding where the person is, deleting places and what leaves the phone, windows, records, heat, spraying, drives, failures, offline, hostile text, every scene and chart in each kind of weather once, the top of the screen, the Radar cross, the loops' pictures, where NOAA's pictures lie on the map and what is said when one fails, the fronts, and accessibility. `ios/tests/main.swift` checks the widget's rules and that the app's storage stays out of backups, on GitHub.

**Pictures with made-up weather**, from the `tests` folder, after `npm ci`. This makes one for each kind of weather, by day and by night. Change the tab, `store`, `width` and `now` as needed; `answers.js` lists the values.

```
node - <<'EOF'
const { serve, launch, open } = require('./server');
const OUT = '../../pictures/'; // beside the repository, not in it
const KINDS = { clear: 0, partly: 2, cloudy: 3, fog: 45, rain: 63, snow: 73, storm: 95 };
(async () => {
  require('fs').mkdirSync(OUT, { recursive: true });
  const site = await serve(), browser = await launch();
  for (const day of [1, 0]) for (const [kind, weather_code] of Object.entries(KINDS)) {
    const a = await open(browser, site.url, { tab: 'today', width: 390, height: 844,
      weather: { now: { weather_code, is_day: day, wind_gusts_10m: 27 }, alerts: [] },
      store: { set: { look: 'plains', vplains: day ? 'day' : 'night', motion: 'calm' } } });
    a.page.on('console', m => m.type() === 'warning' && a.errors.push(m.text()));
    await a.page.waitForTimeout(2000);
    await a.page.screenshot({ path: OUT + (day ? 'day-' : 'night-') + kind + '.png' });
    console.log(day ? 'day' : 'night', kind, a.errors);
    await a.close();
  }
  await browser.close(); site.close();
})();
EOF
```

Good to know:

- `now` sets this moment and every hour to the same values, so charts come out flat. To change one hour, run `a.page.evaluate(() => { W.hourly.pressure_msl[I + 3] = 990; renderAll(); })`.
- A value of null in `now` is one that the service left out.
- `visibility` in `now` is in feet, as Open-Meteo sends it: 52,800 is 10 miles.
- The clock is your computer's, so the sun on its arc and "The sun has set" follow the real time.
- `init` is code that runs before the page's own (the location tests use it for a pretend phone, `sayWhere`), `allow: ['geolocation']` a permission given beforehand. `iphone: true` shows it as added to a Home Screen, `scale: 3` gives it an iPhone's sharp screen, `down: host => true` inside `weather` makes services fail. Inside `weather` go also `alerts`, `current` (values that only "now" has), `limit: true` (the usual forecast service refuses), `afd` (the forecaster notes on Radar), `grid` (the National Weather Service's hourly grid), `taf`, `rain` (the rain gauge), `fronts` (the map of fronts), `wbgt` (heat level), `obs` (an airport reading), `air` (airspace at the pin), `tfr` and `abroad`; `answers.js` explains each. `offlineCopy: true` allows `sw.js`, but the page only starts it on https, so register it as the test "no signal" does.
- Maps come out as one plain color, because the tiles are made up.

**Look at every visible change** at 320 and 390 px, in a light look, a dark look and Night vision, with Motion set to Reduced, before you ask for a yes.

**Pictures of the real iPhone app or widgets** need a Mac, so they come from a temporary workflow in GitHub Actions on a branch named `claude/…-scratch`, which starts an iPhone simulator. `claude/theme-widgets-scratch` draws every Home Screen widget, each to its own picture (`ios/shots/Shots.swift`), `claude/lock-widget-scratch` the Lock Screen and `claude/contour-scratch` the app; `claude/offline-widgets-scratch` puts the real widgets on the simulator's Home Screen, cuts the connection and restarts it (`ios/shots/real.sh`); copy their `.github/workflows/shots.yml` while those branches exist. It takes about 25 minutes. Never merge a scratch branch.

## 11. Publish, check and go back

**A merge to `main` is the release.** There is no other step and no waiting room. It sets off, by itself:

| What | Where | How long |
| --- | --- | --- |
| Vercel | https://weather-dx.vercel.app, with `api/tfr.js` | About a minute |
| GitHub Pages | https://bubbyfishspla.github.io/Weather | A few minutes |
| `iOS app` workflow | A GitHub release `ios-1.0.N` with `WeatherDX.ipa` and `sidestore.json` | About 5 minutes. Skipped when only .md files changed. It can also be started by hand; on `main` that makes a release too |
| `Tests` workflow | GitHub Actions | 2 minutes. It does not hold back the release, so wait for green before you merge |

**Steps**

1. A branch from an up to date `main`. Make the change, raise `V`, update this guide and any of the text pages, run the tests.
2. Push it and open a draft pull request: "Before:" and "After:" in plain words, then how. Tests and an iPhone build run on the branch. Vercel builds a preview that only the owner can open.
3. Show the owner pictures and ask. **Merge only on the owner's own yes**, as a squash merge (`gh pr ready NUMBER`, then `gh pr merge NUMBER --squash`).
4. Watch the runs (`gh run list --branch main`), then check that it is live:

```
curl -s https://weather-dx.vercel.app/sw.js | grep -o "wx-v[0-9]*" | head -1
curl -s https://bubbyfishspla.github.io/Weather/sw.js | grep -o "wx-v[0-9]*" | head -1
curl -s https://weather-dx.vercel.app/api/tfr | head -c 200
curl -sL https://github.com/Bubbyfishspla/Weather/releases/latest/download/sidestore.json
```

Both sites show the new `V`, the TFR answer starts with its version and time, and `sidestore.json` names the new version, which is 1.0 and the run number of the `iOS app` run on `main`. After a change under `ios/` alone, `V` stays the same and only `sidestore.json` tells you. Then open the site once and look at what changed.

**Branches on top of each other.** After a squash merge of the lower one, bring the next up to date with `main` before you merge it, and give it a `V` of its own: two open branches can easily have taken the same number.

**How it reaches people.** An installed web app looks for a new `sw.js` each time it opens or comes back on screen, and reloads once no sheet is open. SideStore reads `sidestore.json`, which lists only the newest version and its checksum, and offers the update.

**Go back.** Revert the merge on a new branch (`git revert COMMIT`; a squash merge is one ordinary commit), set `V` to a new higher number, and merge that. The revert puts the old number back, and the tests only see that it differs, so do this by hand. It also makes a new iPhone release. In an emergency the owner can put back an older deployment faster in their Vercel account (Instant Rollback). GitHub Pages and the iPhone app don't follow, and new merges don't go live on Vercel until that rollback is undone there.

**When the iPhone build fails or is stuck.** The websites are live by then and the iPhone app is not. For a failure, start the failed job again or merge a fix. Runs on one branch wait for each other, so cancel a stuck run and start it again. The number in the version is the run number, and branches use numbers too, so versions skip.

`main` can't be deleted or force-pushed. A direct push is possible and would go live at once, so don't.

## 12. The iPhone app and its widgets

`ios/project.yml` describes the project; XcodeGen makes the Xcode project from it, so there is none in the repository. It runs on iOS 17 and later. The build copies the whole web app into the app, except `ios`, `api`, `tests`, `vercel.json`, .md files and hidden files. A change to the web app therefore needs a new release to reach the iPhone app, which every merge makes.

| File | Job |
| --- | --- |
| `WeatherDX/WeatherDXApp.swift` | Shows the bundled pages from `wxapp://localhost` (`BundleScheme`), and answers the page (`WebHost`): `geo` location, `cal` calendar, `google` sign-in, `icon`, `share` for a flight record, `widget` for the widgets' background. Only the app's own page may ask (`isOwnPage`). Other links open in Safari |
| `WeatherDX/LocalOnly.swift` | Leaves the page's storage, with the saved places, out of iCloud and computer backups |
| `WeatherDX/GoogleSignIn.swift` | Google's sign-in sheet; the lasting sign-in stays in the Keychain |
| `Shared/WidgetPick.swift` | The background that the app's Settings give the widgets: what is kept, and where the folder is that both can open. In the app and in the widgets |
| `Shared/AppGroup.entitlements` | Asks for that folder |
| `WeatherDXWidget/Model.swift` | The widgets' own forecast (`Forecast.load`), what it says for an hour (`read`), severe warnings (`Warnings`), words (`word`), what the Lock Screen shows (`Lock`), what is said with nothing to show (`Notice`) and about a saved forecast (`savedAt`), location, storage (`Store`), when to load (`Loader`) and whether there is a connection (`Net`) |
| `WeatherDXWidget/Views.swift` | Layout. `Ctx` holds the parts: `hero` (now), `sky` (sun path), `next` (24 hours), `tenDays`. `WidgetBody` puts them together by size and by the look's layout, `Backdrop` is the picture behind them, `LockViews` is the Lock Screen |
| `WeatherDXWidget/Looks.swift` | The twelve looks (`NAMES`, `KEYS`, `VERSIONS`), what a widget is set to (`Choice`), and which picture and colors that gives now (`Pics`, `lookOf`) |
| `WeatherDXWidget/Original.swift` | Flyway's version "Original": the colors and hills of the widget from before the pictures, drawn in Swift |
| `WeatherDXWidget/Pictures/` | The backgrounds, made by `ios/pictures/`, and `looks.json` with their colors. Never edit these by hand |
| `WeatherDXWidget/Shapes.swift` | The sun's path and the line of temperatures |
| `WeatherDXWidget/WeatherDXWidget.swift` | The widgets in the gallery, the settings behind a long press, timeline (new forecast about every 30 minutes, an entry each hour), the look and refresh buttons |
| `tests/main.swift` | Checks of `Model.swift`, run before each build |
| `scripts/icons.sh`, `scripts/source.py` | App icons from `icons/`; the SideStore file |
| `pictures/` | Makes the widgets' backgrounds from the app's own: `make.js`, `finish.py`, `preview.js` and a file for each look in `themes/` |

**The widgets and their themes**

The gallery has six widgets. **Weather DX** shows any look: after a long press, Edit Widget picks the theme and its version, or leaves it to the button on the widget, which is how it starts and how widgets from before that choice go on. **Plains** (with its field), **Launch day**, **First chair**, **Above the clouds** and **Isobars** have one of their own. The Lock Screen widgets belong to Weather DX and have no theme.

A widget can't run the app's drawing code. So `ios/pictures/make.js` opens the app in Chrome with made-up weather, draws each look in every weather and time of day it knows, and saves a small and a wide picture of each. `finish.py` measures the words' contrast on every picture, lays a soft veil behind them where they would read at less than 4.5 to 1, and saves the look's colors from the app's own style sheets. What the app draws from a forecast's numbers (temperatures, wind, pressure) is left out, because a saved picture can't keep up with them.

**When a look changes in the app**, or is added:

1. `cd tests && npm ci --ignore-scripts`, and `python3 -m pip install pillow numpy`.
2. `cd ../ios/pictures && node make.js plains` for one look, or without a name for all twelve (about 10 minutes). The top of `make.js` explains the theme files, `--only` for a few pictures while you work, and `node preview.js plains-wheat-day` for a look at them with words on top.
3. Look at the table it prints: no "words too faint", and no strong veil. Then look at the pictures.
4. For a new look: a file in `themes/`, its name at the end of `NAMES` and `KEYS` in `Looks.swift` (the look button remembers a place in that list), its versions in `VERSIONS`, a case in `ThemeSetting`, and a new top number in `Store.look`. `files.test.js` fails when a look, a version or a picture is missing.

Some theme files change the scene's own code while it loads, to move things to where a widget has room. They stop with an error when that code no longer fits.

Three layouts, set in the theme file: `scene` (all words at the top left, the rest is picture), `arc` (words on the left, the sun's path on the right) and `frog` (words above and below the frog). Words get smaller with the widget (`k` in `Ctx`), so they stay where the picture is quiet. On Plains the tractor stands right beside them, so its theme file says where the words end (`words`), and the line with the sky's words never gets wider than that. An iPad's widest widget shows the picture in its left half and the cards on the right. On a tinted Home Screen iOS takes the picture away.

Flyway has a second version, **Original**, only in the widget: the hills as they were before the pictures. It has no pictures and follows the sun, not the weather. `Look.old` is set for it, and `Views.swift` asks for that where it differs: buttons without a circle, the line about daylight without a box, square cards, words that keep their size. So it is not in `VERSIONS`, which lists the versions that have pictures.

**The background picked in the app's Settings**

Settings, Widgets is only in the iPhone app (`wgAsk`, `wgShow` and `wgPick` in `app.js`). Who decides what a widget shows:

1. A background picked there counts for every Home Screen widget, also those with a theme of their own, and hides the look button. The texts under Edit Widget say so.
2. With "Picked on each widget", which is how it starts, the long press decides, or the look button on a Weather DX widget that is left on it.

An app and its widgets can only share a folder that Apple gives them, an App Group. SideStore reads the wish for one from the app's signature, makes the group under the person's own Apple ID and adds their team's name to it. So `ios.yml` signs the build without a certificate, only to carry the wish, `WidgetPick.names` looks the new name up in the profile that SideStore adds, and `scripts/source.py` lists the permission, because SideStore and AltStore refuse an app that asks for more than its source says. Other ways to install may leave the group out. Then the settings are gray and say to use Edit Widget, and the widgets work as before.

A new look or version needs its place in `WGV` in `app.js` when its radios aren't named like the others. `app.test.js` compares the choices with `Looks.swift`.

Never change a widget's `kind`, or widgets that people have placed go blank.

**What a widget calls the place**

A widget shows the name Apple has for the very spot (`Loader.town`). On a base or a campus that can be a short name. That stays as it is: the owner wants it by default. `Naming` has two more ways, picked with "Place name" under Edit Widget, or for all widgets in the app's Settings, Widgets, which comes first like the background:

- **Closest city** (`nameCity`) comes from OpenStreetMap, like the app's own names. On a base or in open country that often has only a county, so there it is the closest place on the National Weather Service's list. Only a widget that shows it asks for it, again after 2 km. Without an answer, or outside the US with only a county, it says "Current location", never the short name.
- **Current location** is just those words.

`NameSetting` (Edit Widget), `Naming` and the choices of `wgP` in `index.html` belong together; a test compares them.

**Where the phone is, in the app**

The page asks through `navigator.geolocation`, which `bridge` in `WeatherDXApp.swift` puts in Safari's place, and `Geo` answers with every position Core Location has. `window.WXGEO` tells the page what iOS allows, and an event named `wxgeo` that it changed. When somebody taps Use my location while Precise Location is off, iOS asks whether the app may see the exact place this once (`requestTemporaryFullAccuracyAuthorization`, with the text under `Exact` in `project.yml`).

**Without a connection**

Every forecast that loads is saved with all its hours. A widget that gets no new one shows the saved forecast's own hour, day and picture for the present moment, and moves on each hour. Once that forecast is over an hour old the widget says when it was saved ("Saved 2:05 PM", with the day once that isn't today): where the sunset stands, beside the buttons above the sun's path, or on a small widget under the sky or in place of the high and low. It is a time and not an age, because iOS may leave a widget as it is for hours. The round Lock Screen widget and the line above the clock have no room for it.

When no hour is left, or nothing was ever saved, `Notice` says why: "Offline" with "No saved forecast" or "Saved forecast ran out", or "No forecast yet" when there is a connection and the service failed. The last saved hour is never shown as the weather now: `read()` gives nothing after it.

iOS gives a widget about 30 seconds to answer. After that it stops the widget ("Watchdog provision violated for getTimelines" in the log of `chronod`) and asks again an hour later. Right after a restart or an update of the app there is no earlier picture to show, so the widget is an empty gray box all that time. Up to and including release 1.0.113 the widgets waited up to 12 seconds for the location and 20 for the forecast, which was too long with a weak signal. Now `Loader.update` asks `Net.down()` first and goes straight to the saved forecast without a connection. The other waits are 4 seconds for the location when there is a place to go on with (8 when there is none) and 10 for the forecast (`Net.session`). Keep the sum well under 30.

**To change words or a value on a widget**

1. The sky's words are `word()` in `Model.swift`. The Lock Screen uses `Lock.words()`, which adds how hard it falls and uses `word()` for the rest. Other texts are in `Views.swift`, in the part they belong to. Lock Screen texts are `range`, `chance` and `spoken` (read aloud) in `Lock`.
2. Small, medium, large and extra large share those parts, but the words above the cards differ by layout (`words`, `hero` and `frog`), so check all three. Space is tight: keep `minScale`.
3. Update `tests/main.swift`. It expects exact texts, such as "Overcast" and "3% rain", and fails the build when they differ. It also fails on any word about drones.
4. Push the branch. With no Mac this is how you compile. Mistakes in `Model.swift` and failed checks stop the step "Check the widget's rules and what stays out of backups" and stand only in its log (`gh run list`, then `gh run view RUN --log-failed`). Mistakes in the other files also show as notes on the run. For pictures, see part 10.
5. `sw.js` needs no new `V` for a change under `ios/` alone.

The widgets' words differ from the site's: "Clear" for "Sunny", "Mostly clear" for "Partly cloudy" (code 1), "Overcast" for "Cloudy". They read Open-Meteo and the NWS themselves, so a change to the site's data does not reach them.

## 13. What the owner has decided

These hold until the owner says otherwise. Don't undo them in passing.

- Nothing goes live without the owner's yes to that change, with pictures first for anything visible.
- Danger comes first: warnings on every tab, ratings that obey them, and words for what could not be checked.
- No accounts, ads or tracking. Saved places, sports, plans and calendars stay on the device, and every saved place can be deleted.
- Only free services. US pollen is a season estimate and says so, because real counts need a paid key.
- Activities took the place of the old Hourly tab.
- Google Calendar is open to anyone. Google shows a warning that the app is unverified and allows 100 people in all until it reviews the app, which needs a homepage on a domain of our own.
- Every theme in the app has a widget that looks like it. Flyway's first widget stays as the version "Original".
- The Lock Screen widgets show the weather now and never mention drones. Only a severe warning may take the sky's place.
- Backgrounds run to the very top of the screen on every tab, behind the clock.
- The Topo background is drawn upright with smooth lines on phones.
- Plains lets you pick its field: wheat, grass, corn or sunflowers. On its widget the tractor stands in the middle, close to the words.
- The widgets' background can be picked in the app's Settings, for all of them at once.
- The Radar cross stays in one spot.
- The app shows where the person really is, as exactly as the phone knows it, and says "Locating…" while it looks. No guesses.
- The widgets keep Apple's name for the spot. The closest city and "Current location" are choices in Settings.
- The pictures in Radar's Layers list say what each choice is, so they are drawn and not live.
- The sun arc on Today stays as large as it is.
- Heat rules and the airport card on Today are off until someone turns them on.
- No notifications while the app is closed. They were offered and skipped.
- The iPhone app is built on GitHub's Intel Macs (`macos-15-intel`), because the newer ones were often all taken.
- The app is called Weather DX. It used to be Drone WX.

## 14. Not tried yet, and open work

**Not tried on a real device:** the calendar permission, Google sign-in inside the iPhone app, the background that Settings gives the widgets (above all whether SideStore's signing leaves the shared folder in place), the Lock Screen widgets, warnings on top of the tabs, TFRs, the charts and scenes, the Radar cross, the loops' pictures, the fronts, sharing a flight record, and finding the place (above all indoors, right after a flight and with Precise Location off) on an iPhone; anything on an Android phone. They were checked in Chrome, WebKit or the iPhone simulator. Say so when you report on them. The medium Plains widget has been seen working on an iPhone; the other Home Screen widgets only in the simulator.

**Known differences, nothing planned:** the widgets' pictures stand still, their moon is always full, and sunset uses the sunrise picture. The widgets name only the warnings in `Warnings.severe`, not flash floods, heat or cold, and no lightning.

**Open work.** The list on GitHub is the truth; write down here what opens, lands or is dropped. No pull request is waiting.

Most other `claude/…` branches are finished work that is already on `main`, and those named scratch must never be merged. If you are not sure about one, compare it with `main` and ask the owner.
