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
    for (i, k) in KEYS.enumerated() {
        if !Pics.all.sets.keys.contains(where: { $0 == k || $0.hasPrefix(k + "-") }) { continue }
        for v in VERSIONS[k] ?? [""] {
            let main = v == (VERSIONS[k] ?? [""])[0], c = Choice(look: i, version: v.isEmpty ? nil : v)
            for (w, p, t) in main ? sky : Array(sky.prefix(2)) {
                let x = made(t, CODE[w]!, p)
                for (f, fam, W, H) in big where main || f != "X" { save("\(k)_\(v)_\(p.rawValue)_\(w)_\(f).jpg", Tile(ch: c, fam: fam, W: W, H: H, wx: x, p: p)); n += 1 }
                await Task.yield()
            }
            if main || k == "chart" || k == "sea" { for (f, fam, W, H) in big.prefix(3) { save("\(k)_\(v)_dark_partly_\(f).jpg", Tile(ch: c, fam: fam, W: W, H: H, wx: made(72, 2, .day), dark: true)) } }
            if main {
                for (w, p) in [("partly", Phase.day), ("storm", .night)] { for (f, fam, W, H) in tiny { save("\(k)_\(v)_tiny-\(p.rawValue)_\(w)_\(f).jpg", Tile(ch: c, fam: fam, W: W, H: H, wx: made(p == .day ? 104 : -12, CODE[w]!, p), p: p, place: "Upper Testville")) } }
                var b = c; b.button = true
                save("\(k)_\(v)_x_button_M.jpg", Tile(ch: b, fam: .systemMedium, W: 364, H: 170, wx: made(72, 57, .day), place: "Upper Testville Heights"))
                save("\(k)_\(v)_x_button_m.jpg", Tile(ch: b, fam: .systemMedium, W: 292, H: 141, wx: made(72, 57, .day), celsius: true))
                save("\(k)_\(v)_x_none_M.jpg", Tile(ch: c, fam: .systemMedium, W: 364, H: 170, wx: nil, place: ""))
                save("\(k)_\(v)_x_none_L.jpg", Tile(ch: c, fam: .systemLarge, W: 364, H: 382, wx: nil, place: ""))
                save("\(k)_\(v)_x_old_M.jpg", Tile(ch: c, fam: .systemMedium, W: 364, H: 170, wx: made(72, 3, .day, age: 2.3), old: true))
                save("\(k)_\(v)_x_old_S.jpg", Tile(ch: c, fam: .systemSmall, W: 170, H: 170, wx: made(72, 3, .day, age: 2.3), old: true))
                save("\(k)_\(v)_x_tinted_L.jpg", Tile(ch: c, fam: .systemLarge, W: 364, H: 382, wx: made(72, 3, .day), plain: true))
            }
        }
    }
    try? "\(n)".write(to: doc.appendingPathComponent("done.txt"), atomically: true, encoding: .utf8)
}

@main struct Shots: App {
    var body: some Scene { WindowGroup { Text("Drawing").task { await all() } } }
}
