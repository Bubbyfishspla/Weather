// Checks the widget's rules on the build computer, with made-up weather: swiftc WeatherDXWidget/Model.swift WeatherDX/LocalOnly.swift Shared/WidgetPick.swift tests/main.swift -o build/check && build/check
import Foundation

var failed = 0
func check(_ name: String, _ ok: Bool) {
    print((ok ? "ok      " : "FAILED  ") + name)
    if !ok { failed += 1 }
}

let now: MS = 1_800_000_000_000, hour: MS = 3_600_000
// noon on a day with a low of 64 and a high of 88: the first hour is now, and midnight is 12 hours on
func wx(temp: Double = 72, code: Int = 3, lo: Double = 64, hi: Double = 88, pops: [Int] = [3], hourTemp: Double = 72, hourCode: Int = 3, warns: [Warn]? = nil) -> WX {
    let hours = (0..<30).map { Hour(at: now + Double($0) * hour, temp: hourTemp, code: hourCode, day: true, pop: $0 < pops.count ? pops[$0] : 0) }
    let days = (0..<2).map { d -> Day in
        let at = now + (Double(d) * 24 - 12) * hour
        return Day(at: at, hi: hi, lo: lo, code: code, pop: 5, rise: at + 7 * hour, set: at + 17 * hour)
    }
    return WX(at: now, zone: "America/Chicago", temp: temp, feel: temp, code: code, hours: hours, days: days, warns: warns)
}
func lock(_ w: WX?, at t: MS = now, celsius: Bool = false) -> Lock? { Lock(w, now: t, celsius: celsius) }

let plain = lock(wx())
check("temperature, high and low", plain?.temp == 72 && plain?.range == "H:88° L:64°")
check("the sky in words", plain?.sky == "Overcast")
check("the chance of rain", plain?.chance == "3% rain")
check("the dot sits between the low and the high", abs((plain?.spot ?? 0) - 1.0 / 3) < 0.001)
check("read aloud in full", plain?.spoken == "72 degrees, Overcast. High 88, low 64. 3 percent chance of rain today.")
check("Celsius", lock(wx(), celsius: true)?.temp == 22 && lock(wx(), celsius: true)?.range == "H:31° L:18°")

check("hotter than the forecast high: the dot stays at the end", lock(wx(temp: 95))?.spot == 1)
check("colder than the forecast low: the dot stays at the start", lock(wx(temp: 50))?.spot == 0)
check("one temperature all day: the dot is in the middle", lock(wx(lo: 72, hi: 72))?.spot == 0.5)
check("below zero", lock(wx(temp: -12.4, lo: -20, hi: 5))?.temp == -12)

check("heavy rain is told from rain", lock(wx(code: 65))?.sky == "Heavy rain" && lock(wx(code: 63))?.sky == "Rain" && lock(wx(code: 61))?.sky == "Light rain")
check("the highest chance for the rest of today counts", lock(wx(pops: [3, 10, 80, 20]))?.chance == "80% rain")
check("rain after midnight is not today's", lock(wx(pops: Array(repeating: 5, count: 12) + [90]))?.chance == "5% rain")
check("rain that has passed is left out", lock(wx(pops: [90, 90, 10]), at: now + 2 * hour)?.chance == "10% rain")
check("an unknown chance is not shown as 0%", lock(wx(pops: Array(repeating: -1, count: 30)))?.chance == nil)
check("snow is called snow", lock(wx(pops: [70], hourCode: 73))?.chance == "70% snow")
check("in the cold, a dry sky's chance is snow", lock(wx(pops: [70], hourTemp: 20))?.chance == "70% snow")

check("a fresh forecast shows no age", plain?.old == nil)
check("an old one does", lock(wx(), at: now + 3 * hour)?.old == now)
check("no forecast, nothing to show", lock(nil) == nil)
check("a forecast that has run out is not shown as the weather now", lock(wx(), at: now + 30 * hour) == nil)

// without a connection: the saved forecast goes on, hour by hour, and says that it is saved
let days10 = { () -> WX in
    var w = wx()
    w.hours = (0..<228).map { Hour(at: now + Double($0) * hour, temp: 50 + Double($0 % 24), code: $0 == 50 ? 63 : 3, day: true, pop: 0) }
    w.days = (0..<10).map { d in let at = now + (Double(d) * 24 - 12) * hour; return Day(at: at, hi: 80 + Double(d), lo: 60, code: 3, pop: 5, rise: at + 7 * hour, set: at + 17 * hour) }
    return w
}()
check("two days on, the saved forecast shows that hour", read(days10, now: now + 50.4 * hour)?.cur.temp == 52 && read(days10, now: now + 50.4 * hour)?.cur.code == 63)
check("and that day's high", read(days10, now: now + 50.4 * hour)?.today.hi == 82)
check("the last temperature read is not shown as the one now", read(wx(temp: 99), now: now + 1.1 * hour)?.cur.temp == 72)
check("the last saved hour still shows", read(days10, now: now + 227.9 * hour) != nil)
check("after it there is nothing to show, on the Home Screen too", read(days10, now: now + 228 * hour) == nil && read(wx(), now: now + 30 * hour) == nil)
let gmt = TimeZone(identifier: "GMT")!, nine = Date(ms: now).ms - now.truncatingRemainder(dividingBy: 86_400_000) + 9 * hour // 9:00 that day in London
check("a saved forecast says from when it is", savedAt(nine, now: nine + 3 * hour, zone: gmt, is12: false) == "Saved 09:00")
check("with the day, once that is not today", savedAt(nine, now: nine + 24 * hour, zone: gmt, is12: false) == "Saved Fri 09:00")
check("the Lock Screen has room for the day alone", savedAt(nine, now: nine + 24 * hour, zone: gmt, is12: false, short: true) == "Saved Fri")
check("and with the date after a week", savedAt(nine, now: nine + 7 * 24 * hour, zone: gmt, is12: false) == "Saved Jan 15")
check("only one over an hour old does", lock(wx())?.saved(is12: false) == nil && lock(wx(), at: now + 3 * hour)?.saved(is12: false) != nil)
check("read aloud too", lock(wx(), at: now + 3 * hour)?.spoken.hasSuffix("Saved forecast from 3 hours ago.") == true)
check("offline with nothing saved", Notice(.offline, had: false).spoken == "Offline. No saved forecast.")
check("offline and the saved one has run out", Notice(.offline, had: true).spoken == "Offline. Saved forecast ran out.")
check("a service that fails is not called offline", Notice(.other, had: false).title == "No forecast yet" && !Net.lost(Forecast.Failed(why: "HTTP error")))
check("no connection is", Net.lost(URLError(.notConnectedToInternet)) && Net.lost(URLError(.timedOut)) && !Net.lost(URLError(.badServerResponse)))

let tornado = Warn(name: "Tornado Warning", from: now - hour, to: now + hour), wind = Warn(name: "High Wind Warning", from: now - hour, to: now + 6 * hour), advice = Warn(name: "Wind Advisory", from: now - hour, to: now + 9 * hour)
check("a severe warning shows by its name, the most urgent first", lock(wx(warns: [wind, tornado]))?.sky == "Tornado Warning")
check("when it ends, what is left shows", lock(wx(warns: [wind, tornado]), at: now + 2 * hour)?.sky == "High Wind Warning")
check("after the last one, the sky again", lock(wx(warns: [wind, tornado]), at: now + 7 * hour)?.sky == "Overcast")
check("an advisory does not take the sky's place", lock(wx(warns: [advice]))?.sky == "Overcast")

let codes = (0...99).map { lock(wx(code: $0))?.sky ?? "" } + Warnings.severe
check("no drone words on the Lock Screen", !codes.contains { s in s.isEmpty || ["drone", "fly", "caution", "recommended", "ok"].contains { s.lowercased().split(separator: " ").map(String.init).contains($0) } })

// a forecast saved by the version before this one has more in it, and must still open
let old = "{\"at\":1800000000000,\"zone\":\"America/Chicago\",\"temp\":70,\"feel\":69,\"code\":1,\"ws\":5,\"g\":8,\"st\":0,\"hours\":[{\"at\":1800000000000,\"temp\":70,\"code\":1,\"day\":true,\"pop\":5,\"ws\":5,\"g\":8,\"st\":0}],\"days\":[],\"warns\":[{\"name\":\"Tornado Watch\",\"from\":0,\"to\":1,\"st\":1}]}"
check("a forecast saved by an older version still opens", (try? JSONDecoder().decode(WX.self, from: Data(old.utf8)))?.hours.first?.pop == 5)
check("a place in Texas has US warnings", Warnings.covers(31, -98))
check("a place in France is not sent to the US service", !Warnings.covers(48.8, 2.3))

// what a widget calls the place
check("the spot's own name stays as it is", Naming.spot.words(spot: "TBX", city: "Testville") == "TBX")
check("the closest city", Naming.city.words(spot: "TBX", city: "Testville") == "Testville")
check("without a city it says Current location, never the other name", Naming.city.words(spot: "TBX", city: "") == "Current location")
check("or Current location by choice", Naming.here.words(spot: "TBX", city: "Testville") == "Current location")
func osm(_ s: String) -> String? { Naming.city(osm: Data(s.utf8)) }
func nws(_ s: String) -> String? { Naming.city(nws: Data(s.utf8)) }
check("the city is found in the answer", osm("{\"address\":{\"military\":\"Test Base\",\"city\":\"Testville\",\"county\":\"Test County\"}}") == "Testville")
check("a county is not a city", osm("{\"address\":{\"county\":\"Test County\",\"state\":\"Texas\"}}") == nil)
check("then the Weather Service knows the closest one", nws("{\"properties\":{\"relativeLocation\":{\"properties\":{\"city\":\"Sampleton\",\"state\":\"TX\"}}}}") == "Sampleton")
check("an answer without one, or a broken one, gives none", osm("{\"error\":\"Unable to geocode\"}") == nil && osm("<html>") == nil && osm("{\"address\":{\"city\":7}}") == nil && nws("{\"status\":404}") == nil && nws("<html>") == nil)
let named = Data("{\"look\":\"plains\",\"version\":\"corn\"}".utf8)
check("a pick from before the names still opens", (try? JSONDecoder().decode(WidgetPick.self, from: named)) == WidgetPick(look: "plains", version: "corn", sun: nil))

let kept = FileManager.default.temporaryDirectory.appendingPathComponent("wx-" + UUID().uuidString, isDirectory: true)
check("the folder with the saved places is made and left out of backups", LocalOnly.keepOutOfBackups(kept) && LocalOnly.keepOutOfBackups(kept))
check("other folders are not", (try? kept.deletingLastPathComponent().resourceValues(forKeys: [.isExcludedFromBackupKey]).isExcludedFromBackup) != true)
check("without a folder it says no", !LocalOnly.keepOutOfBackups(nil))
try? FileManager.default.removeItem(at: kept)

// the background picked in the app's Settings, and the shared folder's name after SideStore has signed the app
let profile = Data([0x30, 0x82, 0xff, 0x00]) + Data("<?xml version=\"1.0\"?><plist version=\"1.0\"><dict><key>Entitlements</key><dict><key>com.apple.security.application-groups</key><array><string>group.other.app</string><string>group.com.weatherdx.app.ABCDE12345</string></array></dict></dict></plist>".utf8) + Data([0x00, 0xfe])
check("the renamed group is found in the profile", WidgetPick.names(profile: profile, listed: []) == ["group.com.weatherdx.app.ABCDE12345", "group.com.weatherdx.app"])
check("or where older versions of SideStore write it", WidgetPick.names(profile: nil, listed: ["group.com.weatherdx.app.XYZ"]).first == "group.com.weatherdx.app.XYZ")
check("a broken profile leaves the group's own name", WidgetPick.names(profile: Data("<?xml nothing".utf8), listed: []) == ["group.com.weatherdx.app"])
let share = FileManager.default.temporaryDirectory.appendingPathComponent("wx-" + UUID().uuidString, isDirectory: true), corn = WidgetPick(look: "plains", version: "corn", sun: nil)
try? FileManager.default.createDirectory(at: share, withIntermediateDirectories: true)
check("no pick at first", WidgetPick.read(share) == nil)
check("a pick is kept", WidgetPick.keep(corn, share) && WidgetPick.read(share) == corn)
check("a name alone is kept too", WidgetPick.keep(WidgetPick(look: "own", name: "city"), share) && WidgetPick.read(share)?.name == "city")
check("and taken back", WidgetPick.keep(nil, share) && WidgetPick.read(share) == nil && WidgetPick.keep(nil, share))
check("without a shared folder nothing is kept, and it says so", !WidgetPick.keep(corn, nil) && WidgetPick.read(nil) == nil)
try? FileManager.default.removeItem(at: share)

print(failed == 0 ? "All widget checks passed." : "\(failed) widget checks failed.")
exit(failed == 0 ? 0 : 1)
