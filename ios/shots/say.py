# Scratch only: the widget says in the log when it is asked and when it answers.
f = 'WeatherDXWidget/WeatherDXWidget.swift'; w = open(f).read()
a = '        let now = Date()\n        let trouble = await Loader.update(now: now.ms)\n'
assert a in w
w = w.replace(a, '        let now = Date()\n        NSLog("WXT timeline asked %@ saved %d", String(describing: context.family), Store.wx == nil ? 0 : 1)\n        let trouble = await Loader.update(now: now.ms)\n        NSLog("WXT timeline ready after %.1f s trouble %@ saved %d", Date().timeIntervalSince(now), String(describing: trouble), Store.wx == nil ? 0 : 1)\n')
open(f, 'w').write(w)
