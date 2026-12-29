// Scratch only, never merged: draws the Home Screen widgets' own views in Apple's iPhone simulator with made-up weather, one picture each.
import SwiftUI
import WidgetKit
import CoreLocation

let HR: MS = 3_600_000, NOON: MS = 1_800_000_000_000 + 10 * 3_600_000 // noon in Chicago
// midday, sunrise or late evening; an old forecast needs the real clock, which counts its age
func at(_ p: Phase, real: Bool = false) -> MS { real ? Date().ms : NOON + (p == .day ? 0.4 : p == .dawn ? -4.9 : 10.2) * HR }
let CODE: [String: Int] = ["clear": 0, "partly": 2, "cloudy": 3, "fog": 45, "rain": 63, "snow": 73, "storm": 95]
func made(_ temp: Double, _ code: Int, _ p: Phase, age: Double = 0) -> WX {
    let now = at(p, real: age > 0), day0 = now - (p == .day ? 5.4 : p == .dawn ? 0.1 : 15.2) * HR // sunrise at 7
    let t = now - age * HR
    let hours = (0..<31).map { j -> Hour in let at = t + Double(j) * HR, h = (at - day0) / HR; return Hour(at: at, temp: temp + 9 * sin(Double(j) / 24 * 6.28), code: j == 0 ? code : [code, 3, 2, 61, 2, 0, 1][j / 4 % 7], day: h.truncatingRemainder(dividingBy: 24) >= 0 && h.truncatingRemainder(dividingBy: 24) < 12, pop: [5, 20, 45, 70, 30, 10, 0, 0][j / 4 % 8]) }
    let days = (0..<10).map { d -> Day in let r = day0 + Double(d) * 24 * HR; return Day(at: r - 7 * HR, hi: temp + 8 - Double(d % 4) * 2, lo: temp - 15 + Double(d % 3) * 3, code: [code, 2, 61, 3, 0, 1, 80, 2, 0, 3][d], pop: [20, 0, 80, 30, 0, 0, 60, 10, 0, 20][d], rise: r, set: r + 12 * HR) }
    return WX(at: t, zone: "America/Chicago", temp: temp, feel: temp, code: code, hours: hours, days: days, warns: nil)
}

struct Tile: View {
    let ch: Choice, fam: WidgetFamily, W: Double, H: Double, wx: WX?
    var p = Phase.day, old = false, dark = false, plain = false, celsius = false, place = "Testville"
    var body: some View {
        let T0 = at(p, real: old), R = read(wx, now: T0), L = lookOf(ch, R, dark: dark, plain: plain)
        ZStack {
            if plain { Color(red: 0.25, green: 0.3, blue: 0.4) } else { Backdrop(L: L, fam: fam) }
            WidgetBody(c: Ctx(W: W, H: H, fam: fam, L: L, R: R, choice: ch, place: place, notice: Notice(nil, had: true), now: T0, isC: celsius, is12: true, zone: TimeZone(identifier: "America/Chicago")!))
        }
        .foregroundColor(Color(hex: L.tx)).tint(Color(hex: L.acc)).frame(width: W, height: H).containerShape(RoundedRectangle(cornerRadius: 22, style: .continuous)).environment(\.colorScheme, dark ? .dark : .light)
    }
}

@MainActor func save(_ name: String, _ v: some View) {
    let r = ImageRenderer(content: v); r.scale = 2.5; r.isOpaque = true
    let f = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0].appendingPathComponent(name)
    if let i = r.uiImage, let d = i.jpegData(compressionQuality: 0.85) { try? d.write(to: f) }
}

@MainActor func all() async {
    let doc = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
    let w = made(72, 3, .day)
    for (i, k, v) in [(FLYWAY, "fly", "app"), (FLYWAY, "orig", "original"), (6, "frog", "drawn"), (7, "plains", "wheat")] as [(Int, String, String)] {
        for (n, x) in [("spot", Naming.spot), ("city", .city), ("here", .here), ("none", .city)] {
            let name = x.words(spot: "TBX", city: n == "none" ? "" : "Testville")
            for (f, fam, W, H) in [("S", WidgetFamily.systemSmall, 141.0, 141.0), ("M", .systemMedium, 338.0, 158.0), ("L", .systemLarge, 338.0, 354.0)] { save("\(k)_\(n)_\(f).jpg", Tile(ch: Choice(look: i, version: v), fam: fam, W: W, H: H, wx: w, place: name)) }
        }
    }
    // the real services, at two large bases of the armed forces and in a small town: Apple's name for the spot beside the closest city
    var out = ""
    for (n, lat, lon) in [("base in Alaska", 61.2513, -149.8064), ("base in Washington", 47.1063, -122.5643), ("base in North Carolina", 35.1396, -79.0060), ("Moab", 38.5733, -109.5498), ("open country in Kansas", 38.62, -98.93), ("a suburb of Chicago", 42.05, -87.69), ("Bordeaux", 44.84, -0.58), ("open country in Canada", 51.3, -106.4)] {
        let c = CLLocationCoordinate2D(latitude: lat, longitude: lon); Store.spot = c; Store.city = ""
        let apple = await Loader.town(c); await Loader.nameCity(); out += "\(n): Apple \(apple ?? "-"), closest city \(Store.city)\n"
        let u = URL(string: "https://nominatim.openstreetmap.org/reverse?format=json&lat=\(lat)&lon=\(lon)")!
        if let d = try? await URLSession.shared.data(from: u).0, let j = try? JSONSerialization.jsonObject(with: d) as? [String: Any], let a = j["address"] as? [String: Any] { out += "   the app's own look-up: \(a.filter { ["city", "town", "village", "hamlet", "suburb", "municipality", "county", "state"].contains($0.key) })\n" }
        try? await Task.sleep(nanoseconds: 1_500_000_000)
    }
    try? out.write(to: doc.appendingPathComponent("names.txt"), atomically: true, encoding: .utf8)
    try? "done".write(to: doc.appendingPathComponent("done.txt"), atomically: true, encoding: .utf8)
}

@main struct Shots: App {
    var body: some Scene { WindowGroup { Text("Drawing").task { await all() } } }
}
