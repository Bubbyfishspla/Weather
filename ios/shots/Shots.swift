// Scratch only, never merged: draws the widgets' own views in Apple's iPhone simulator with made-up weather, offline, one picture each. Built twice: with the widgets as they were, and as they are now.
import SwiftUI
import WidgetKit

let HR: MS = 3_600_000, NOON: MS = 1_800_000_000_000 + 10 * 3_600_000 // noon in Chicago
func at(_ p: Phase) -> MS { (NEW ? NOON : (Date().ms / 60_000).rounded() * 60_000) + (p == .day ? 0.4 : p == .dawn ? -4.9 : 10.2) * HR * (NEW ? 1 : 0) }
let CODE: [String: Int] = ["clear": 0, "partly": 2, "cloudy": 3, "fog": 45, "rain": 63, "snow": 73, "storm": 95]
/// A forecast read `age` hours before this moment, which then promised this weather for now. keep: how many hours of it were saved.
func made(_ temp: Double, _ code: Int, _ p: Phase, age: Double = 0) -> WX {
    let now = at(p), day0 = now - (p == .day ? 5.4 : p == .dawn ? 0.1 : 15.2) * HR // sunrise at 7
    let t = now - age * HR, keep = NEW ? 235 : 31
    let hours = (0..<keep).map { j -> Hour in let at = t + Double(j) * HR, d = Double(j) - floor(age), h = (at - day0) / HR; return Hour(at: at, temp: temp + 9 * sin(d / 24 * 6.28), code: d < 0 ? 3 : d == 0 ? code : [code, 3, 2, 61, 2, 0, 1][Int(d) / 4 % 7], day: (h + 240).truncatingRemainder(dividingBy: 24) < 12, pop: [5, 20, 45, 70, 30, 10, 0, 0][max(0, Int(d)) / 4 % 8]) }
    let back = Int(ceil(age / 24))
    let days = (0..<10).map { d -> Day in let r = day0 + Double(d - back) * 24 * HR; return Day(at: r - 7 * HR, hi: temp + 8 - Double(d % 4) * 2, lo: temp - 15 + Double(d % 3) * 3, code: [code, 2, 61, 3, 0, 1, 80, 2, 0, 3][d], pop: [20, 0, 80, 30, 0, 0, 60, 10, 0, 20][d], rise: r, set: r + 12 * HR) }
    return WX(at: t, zone: "America/Chicago", temp: temp, feel: temp, code: code, hours: hours, days: days, warns: nil)
}

struct Tile: View {
    let ch: Choice, fam: WidgetFamily, W: Double, H: Double, wx: WX?
    var p = Phase.day, off = true, plain = false, place = "Testville"
    var body: some View {
        let T0 = at(p), R = read(wx, now: T0), L = lookOf(ch, R, dark: false, plain: plain)
        ZStack {
            if plain { Color(red: 0.25, green: 0.3, blue: 0.4) } else { Backdrop(L: L, fam: fam) }
            WidgetBody(c: ctx(W, H, fam, L, R, ch, place, T0, off: off, had: wx != nil))
        }
        .foregroundColor(Color(hex: L.tx)).tint(Color(hex: L.acc)).frame(width: W, height: H).containerShape(RoundedRectangle(cornerRadius: 22, style: .continuous)).environment(\.colorScheme, .light)
    }
}

@MainActor func save(_ name: String, _ v: some View) {
    let r = ImageRenderer(content: v); r.scale = 2; r.isOpaque = true
    let f = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0].appendingPathComponent(name)
    if let i = r.uiImage, let d = i.jpegData(compressionQuality: 0.85) { try? d.write(to: f) }
}

@MainActor func all() async {
    let doc = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0], v = NEW ? "new" : "old"
    let big: [(String, WidgetFamily, Double, Double)] = [("S", .systemSmall, 170, 170), ("M", .systemMedium, 364, 170), ("L", .systemLarge, 364, 382), ("X", .systemExtraLarge, 715, 342)]
    let tiny: [(String, WidgetFamily, Double, Double)] = [("tS", .systemSmall, 141, 141), ("tM", .systemMedium, 292, 141), ("tL", .systemLarge, 292, 311)]
    var n = 0
    var list = KEYS.enumerated().map { ($1, Choice(look: $0)) }
    list.append(("original", Choice(look: FLYWAY, version: "original"))); list.append(("photo", Choice(look: 6, version: "photo")))
    for (k, c0) in list {
        var c = c0; c.button = k == "topo"
        for (f, fam, W, H) in big {
            save("\(k)_saved_\(f)_\(v).jpg", Tile(ch: c, fam: fam, W: W, H: H, wx: made(72, 2, .day, age: 5.3)))
            save("\(k)_none_\(f)_\(v).jpg", Tile(ch: c, fam: fam, W: W, H: H, wx: nil, place: ""))
            if NEW { save("\(k)_night_\(f)_\(v).jpg", Tile(ch: c, fam: fam, W: W, H: H, wx: made(-12, 95, .night, age: 50.3), p: .night)) }
            if NEW { save("\(k)_fresh_\(f)_\(v).jpg", Tile(ch: c, fam: fam, W: W, H: H, wx: made(72, 2, .day), off: false)) }
            n += 4
        }
        if NEW { for (f, fam, W, H) in tiny {
            save("\(k)_saved_\(f)_\(v).jpg", Tile(ch: c, fam: fam, W: W, H: H, wx: made(104, 57, .day, age: 50.3), place: "Upper Testville Heights"))
            save("\(k)_none_\(f)_\(v).jpg", Tile(ch: c, fam: fam, W: W, H: H, wx: made(72, 2, .day, age: 300), place: "Upper Testville Heights"))
            n += 2
        } }
        await Task.yield()
    }
    if NEW { for (f, fam, W, H) in tiny + [("nM", .systemMedium, 338, 158), ("nL", .systemLarge, 338, 354)] { var c = Choice(look: 5); c.button = true; save("two_saved_\(f)_new.jpg", Tile(ch: c, fam: fam, W: W, H: H, wx: made(104, 57, .day, age: 50.3))); save("two_today_\(f)_new.jpg", Tile(ch: c, fam: fam, W: W, H: H, wx: made(104, 57, .day, age: 5.3))) } }
    save("plains_tinted_M_\(v).jpg", Tile(ch: Choice(look: 7), fam: .systemMedium, W: 364, H: 170, wx: made(72, 3, .day, age: 5.3), plain: true))
    try? "\(n)".write(to: doc.appendingPathComponent("done.txt"), atomically: true, encoding: .utf8)
}

struct LockSheet: View {
    var body: some View {
        let list: [(String, WX?, Bool)] = [("just read", made(72, 2, .day), false), ("offline, saved 5 hours ago", made(72, 2, .day, age: 5.3), true), ("offline, saved 2 days ago", made(-12, 57, .day, age: 50.3), true), ("offline, nothing saved", nil, true), ("offline, the saved one ran out", made(72, 2, .day, age: 300), true), ("first moments", nil, false)]
        ZStack(alignment: .top) {
            Color(red: 0.13, green: 0.17, blue: 0.24).ignoresSafeArea()
            VStack(alignment: .leading, spacing: 6) {
                ForEach(list.indices, id: \.self) { i in
                    let v = locks(list[i].1, at(.day), off: list[i].2)
                    Text(list[i].0).font(.system(size: 11)).opacity(0.7)
                    v.inline.font(.system(size: 15, weight: .semibold)).frame(width: 234, height: 20)
                    HStack(spacing: 14) { v.rectangular.frame(width: 160, height: 72); v.circular.frame(width: 72, height: 72) }
                }
            }.padding(.top, 50)
        }.foregroundStyle(.white)
    }
}

@main struct Shots: App {
    var body: some Scene { WindowGroup { LockSheet().task { await all() } } }
}
