# Weather DX

Local weather, rain radar, plans and drone flying conditions, in one app that opens fast and works without a signal.

**Open it:** <https://weather-dx.vercel.app>

Weather warnings and lightning near you stand on top of every tab, the worst first, also when the forecast does not load. In the US a backup forecast from the National Weather Service steps in when the usual service does not answer.

- **Today:** now, the next hours and the next 10 days.
- **Activities:** the best hours for your sports and plans, with your calendar if you link it.
- **Drone:** a rating against the Part 107 limits and your drone's wind limits, US airspace, flight restrictions, the nearest airport's report and forecast, and a preflight checklist.
- **Radar:** rain, satellite clouds, wind, storms, hurricanes, wildfires and more on one map.

There are no accounts, ads or tracking. Settings, places and plans stay on your device. It is a planning aid: it does not replace an official warning, an airspace authorization or a preflight briefing.

## Put it on your phone

- **iPhone or iPad, from the web:** open the page in Safari, tap Share, then Add to Home Screen.
- **Android:** open the page in Chrome, then Add to Home screen.
- **iPhone app with widgets:** add this source in [SideStore](https://sidestore.io), then install Weather DX:

  ```
  https://github.com/Bubbyfishspla/Weather/releases/latest/download/sidestore.json
  ```

## Run it on a computer

There is no build step and nothing to install. Serve the folder and open it:

```
python3 -m http.server 8000
```

Then go to <http://localhost:8000>. The offline copy only works on an https address.

## Tests

They open the app in Chrome at phone size with made-up weather, so they need no internet and take a minute or two. They run on every push.

```
cd tests
npm ci
npm test
```

## Where things are

To change something, start with [GUIDE.md](GUIDE.md). In short:

| Files | What they do |
| --- | --- |
| `index.html`, `app.css` | The page and every look |
| `boot.js`, `start.js` | What runs first and last: the look before the page draws, updates, refresh |
| `app.js` | The forecast, Today, Drone, airspace, settings and offline forecasts |
| `grid.js` | Reads the National Weather Service's hourly grid for a spot: every value for every hour, in the units the app keeps |
| `backup.js` | The backup forecast: when the usual service refuses or fails, a place in the US gets the National Weather Service's grid as its forecast. It says what that grid leaves out, and never rates a drone hour as good without it |
| `danger.js` | Warnings and lightning: what is shown on top of every tab, and what each one means for a sport, a plan or a flight |
| `spots.js` | Named spots, the forecast at the drone pin and the way back from it, and the place of a plan |
| `windows.js` | The drone's good hours: which day they are on, where sunset ends them, and what the rules ask for after dark |
| `record.js` | The flight record: what the app showed for one flight, kept on the device, as a PDF or as text |
| `airport.js` | The nearest airport's report (METAR) and forecast (TAF) for pilots: reads the codes, sorts them into the FAA's flight categories and draws the card on Drone and Today |
| `field.js` | Spraying by its own limits, the warning of an inversion, and the rain gauge for each named spot |
| `drives.js` | Two drive times of the person's own, with a line for each on Today |
| `heat.js` | Heat rules for sports: the forecast heat level (WBGT) of each hour with Georgia high schools' practice time, gear and breaks. Off until turned on |
| `activities.js`, `calendar.js`, `google.js`, `places.js` | Sports, plans, calendars and place search |
| `radar.js`, `layers.js`, `lightning.js`, `tfr.js`, `fronts.js` | Map layers, storms, lightning, flight restrictions and weather fronts |
| `art.js` | The drawn scenes of the Flyway and Frog valley looks |
| `scenes.css`, `scenes/` | The Plains, Launch day, First chair, Above the clouds and Isobars looks. `kit.js` holds what they share (sky, sun, clouds, rain, snow, fog, lightning), each look has a file of its own, and the pictures are gray and get their colors from the hour and the weather |
| `scenes/carto.js`, `scenes/chart-*.js`, `scenes/sea-*.js` | The Flight chart and Nautical chart looks, one file for each version, drawn by code when they open. `carto.js` holds what they share (land and sea floor, contour lines, chart lettering, wind barbs, weather signs). Every place, frequency and depth is made up; only the weather, the wind, the sun and the moon are real |
| `loops/` | The drawn picture of each loop in Radar's Layers list |
| `sw.js` | The offline copy and updates |
| `api/tfr.js` | A small server function that reads the FAA's flight restriction list |
| `lib/` | Leaflet, SunCalc and satellite.js, kept with the app |
| `ios/` | The iPhone app and its widgets |
| `tests/` | The tests |

Every data source and its license is on the [data sources page](https://weather-dx.vercel.app/sources.html).
