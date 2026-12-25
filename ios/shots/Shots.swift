// Scratch only, never merged: draws the Home Screen widgets' own views in Apple's iPhone simulator with made-up weather, one picture each.
import SwiftUI
import WidgetKit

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
            WidgetBody(c: Ctx(W: W, H: H, fam: fam, L: L, R: R, choice: ch, place: place, loadError: false, now: T0, isC: celsius, is12: true, zone: TimeZone(identifier: "America/Chicago")!))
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
    let big: [(String, WidgetFamily, Double, Double)] = [("S", .systemSmall, 170, 170), ("M", .systemMedium, 364, 170), ("L", .systemLarge, 364, 382), ("X", .systemExtraLarge, 715, 342)]
    let tiny: [(String, WidgetFamily, Double, Double)] = [("S", .systemSmall, 141, 141), ("M", .systemMedium, 292, 141), ("L", .systemLarge, 292, 311), ("X", .systemExtraLarge, 634, 305)]
    let sky: [(String, Phase, Double)] = [("partly", .day, 72), ("clear", .night, 61), ("clear", .dawn, 58), ("rain", .day, 55), ("snow", .day, 28), ("storm", .night, 66), ("fog", .dawn, 49)]
    var n = 0
    let i = FLYWAY
    for v in ["original", "app"] {
        var c = Choice(look: i, version: v)
        for (w, p, t) in v == "app" ? Array(sky.prefix(3)) : sky { for (f, fam, W, H) in big { save("\(v)_\(p.rawValue)_\(w)_\(f).jpg", Tile(ch: c, fam: fam, W: W, H: H, wx: made(t, CODE[w]!, p), p: p)); n += 1 } }
        if v == "app" { continue }
        for (w, p) in [("partly", Phase.day), ("storm", .night)] { for (f, fam, W, H) in tiny + [("P", .systemSmall, 158, 158), ("Q", .systemMedium, 338, 158), ("R", .systemLarge, 338, 354)] { save("\(v)_tiny-\(p.rawValue)_\(w)_\(f).jpg", Tile(ch: c, fam: fam, W: W, H: H, wx: made(p == .day ? 104 : -12, CODE[w]!, p), p: p, place: "Upper Testville")) } }
        c.sun = .night
        save("\(v)_x_fixednight_L.jpg", Tile(ch: c, fam: .systemLarge, W: 364, H: 382, wx: made(72, 2, .day)))
        c.sun = nil
        save("\(v)_x_dark_L.jpg", Tile(ch: c, fam: .systemLarge, W: 364, H: 382, wx: made(72, 2, .day), dark: true))
        save("\(v)_x_none_M.jpg", Tile(ch: c, fam: .systemMedium, W: 364, H: 170, wx: nil, place: ""))
        save("\(v)_x_old_M.jpg", Tile(ch: c, fam: .systemMedium, W: 364, H: 170, wx: made(72, 3, .day, age: 2.3), old: true))
        save("\(v)_x_tinted_L.jpg", Tile(ch: c, fam: .systemLarge, W: 364, H: 382, wx: made(72, 3, .day), plain: true))
    }
    for f in ["wheat", "grass", "corn", "sunflower"] {
        let c = Choice(look: 7, version: f)
        for (w, p, t) in sky { for (k, fam, W, H) in big.prefix(f == "grass" ? 4 : 3) where k != "S" || f == "grass" { n += 1; save("plains_\(f)_\(p.rawValue)_\(w)_\(k).jpg", Tile(ch: c, fam: fam, W: W, H: H, wx: made(t, CODE[w]!, p), p: p)) } }
        // the longest words, on every phone's size of medium widget
        for (W, H) in [(292.0, 141.0), (321.0, 148.0), (338.0, 158.0), (364.0, 170.0)] {
            n += 1; save("plains_\(f)_long-\(Int(W))_a_M.jpg", Tile(ch: c, fam: .systemMedium, W: W, H: H, wx: made(104, 57, .day), place: "Upper Testville Heights"))
            n += 1; save("plains_\(f)_long-\(Int(W))_b_M.jpg", Tile(ch: c, fam: .systemMedium, W: W, H: H, wx: made(-12, 95, .night), p: .night, place: "Upper Testville Heights"))
        }
        n += 1; save("plains_\(f)_old_M.jpg", Tile(ch: c, fam: .systemMedium, W: 338, H: 158, wx: made(72, 3, .day, age: 22.9), old: true))
    }
    // what the app's Settings hand over
    let kept = WidgetPick(look: "fly", version: "original", sun: "night")
    save("pick_fly_M.jpg", Tile(ch: Choice(kept)!, fam: .systemMedium, W: 364, H: 170, wx: made(72, 2, .day)))
    try? "\(n)".write(to: doc.appendingPathComponent("done.txt"), atomically: true, encoding: .utf8)
}

@main struct Shots: App {
    var body: some Scene { WindowGroup { Text("Drawing").task { await all() } } }
}
