# Working on Weather DX

- Plain HTML, CSS and JavaScript. No build step, no framework, and no packages outside `tests/`.
- **A push to `main` goes live** on both sites and publishes an iPhone release. Work on a branch and open a pull request.
- **Raise `V` in `sw.js`** whenever a file listed there changes. Installed apps keep the old files until `V` changes. A new script or style also has to be added to that list.
- **A new data source needs three edits:** the Content-Security-Policy list at the top of `index.html`, its row in `sources.html`, and `privacy.html` if anything about the person or their place is sent to it.
- **Treat every answer from outside as hostile.** Check its shape, turn numbers into numbers, and put text through `esc()` before it reaches the page.
- **Say what is not known.** When a source did not load or is old, the app says so and never shows a better rating because of it. This matters most on the Drone tab.
- Units arrive as °F, mph and inches. Convert only where a value is shown (`deg()`, `spd()`, `rainU()`).
- Check new screens at 320 px and 390 px wide, in a light look, a dark look and Night vision, with motion set to Reduced.
- Run `npm test` in `tests/` before a push. Tests use made-up places and never a real person's location.
- The repository is public: no names, addresses, keys or home locations in code, commits or pull requests.
