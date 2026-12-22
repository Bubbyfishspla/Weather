// Checks the widget's rules on the build computer, with made-up weather: swiftc WeatherDXWidget/Model.swift tests/main.swift -o build/check && build/check
import Foundation

var failed = 0
func check(_ name: String, _ ok: Bool) {
    print((ok ? "ok      " : "FAILED  ") + name)
    if !ok { failed += 1 }
}

let calm = Raw(ws: 5, g: 8, w120: 10, vis: 10, precip: 0, pop: 5, temp: 70, dew: 50, lowC: 0, code: 1)
func with(_ f: (inout Raw) -> Void) -> Int { var x = calm; f(&x); return fly(x) }

check("a calm day is OK", fly(calm) == 0)
check("gusts at 25 mph ask for caution", with { $0.g = 25 } == 1)
check("wind at 25 mph stops it", with { $0.ws = 25 } == 2)
check("2.5 miles of visibility stops it", with { $0.vis = 2.5 } == 2)
check("a thunderstorm with rain stops it", with { $0.code = 95; $0.pop = 60 } == 2)
check("a possible thunderstorm asks for caution", with { $0.code = 95; $0.pop = 10 } == 1)
check("freezing rain stops it", with { $0.code = 66 } == 2)
check("snow asks for caution", with { $0.code = 73 } == 1)
check("10 °F stops it", with { $0.temp = 10; $0.dew = 0 } == 2)
check("110 °F stops it", with { $0.temp = 110 } == 2)

let now: MS = 1_800_000_000_000, hour: MS = 3_600_000
let day = Day(at: now - 12 * hour, hi: 70, lo: 50, code: 1, pop: 5, rise: now - 5 * hour, set: now + 5 * hour)
func wx(_ warns: [Warn]?, st: Int = 0) -> WX {
    let hours = (0..<8).map { Hour(at: now + Double($0) * hour, temp: 70, code: 1, day: true, pop: 5, ws: 5, g: 8, st: st) }
    return WX(at: now, zone: "America/Chicago", temp: 70, feel: 69, code: 1, ws: 5, g: 8, st: st, hours: hours, days: [day], warns: warns)
}
func words(_ w: WX, at t: MS) -> String { read(w, now: t).map { say($0, SHORT) } ?? "nothing" }
let tornado = Warn(name: "Tornado Warning", from: now - hour, to: now + hour, st: 2), watch = Warn(name: "Tornado Watch", from: now - hour, to: now + 6 * hour, st: 1)

check("no warnings: Weather OK", words(wx([]), at: now) == "Weather OK")
check("warnings not read: only the wind is vouched for", words(wx(nil), at: now) == "Wind OK")
check("a warning shows by its name", words(wx([watch, tornado]), at: now) == "Tornado Warning")
check("a warning raises the call", read(wx([tornado]), now: now)?.cur.st == 2)
check("when it ends, what is left shows", words(wx([watch, tornado]), at: now + 2 * hour) == "Tornado Watch")
check("after the last one, Weather OK again", words(wx([watch, tornado]), at: now + 7 * hour) == "Weather OK")
check("a warning never makes strong wind look better", read(wx([watch], st: 2), now: now)?.cur.st == 2)
check("the widget never says good to fly", !(SAY + SHORT).contains { $0.lowercased().contains("good") })

// a forecast saved by the version before this one has no warnings in it, and must still open
let old = "{\"at\":1800000000000,\"zone\":\"America/Chicago\",\"temp\":70,\"feel\":69,\"code\":1,\"ws\":5,\"g\":8,\"st\":0,\"hours\":[{\"at\":1800000000000,\"temp\":70,\"code\":1,\"day\":true,\"pop\":5,\"ws\":5,\"g\":8,\"st\":0}],\"days\":[]}"
check("a forecast saved by an older version still opens", (try? JSONDecoder().decode(WX.self, from: Data(old.utf8)))?.warns == nil && (try? JSONDecoder().decode(WX.self, from: Data(old.utf8))) != nil)
check("a place in Texas has US warnings", Warnings.covers(31, -98))
check("a place in France is not sent to the US service", !Warnings.covers(48.8, 2.3))

print(failed == 0 ? "All widget checks passed." : "\(failed) widget checks failed.")
exit(failed == 0 ? 0 : 1)
