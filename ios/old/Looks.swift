import SwiftUI
import ImageIO

// The looks of Weather DX, in the app's order. The look button steps through them, and a widget remembers its look by its place in this list, so add new ones at the end.
let NAMES = ["Sky", "Flight chart", "Topo map", "Nautical chart", "Night vision", "Flyway", "Frog valley", "Plains", "Launch day", "First chair", "Above the clouds", "Isobars"]
/// The same looks as the app's code calls them, and the versions each has there. The first version is the usual one.
let KEYS = ["sky", "chart", "topo", "sea", "night", "fly", "frogd", "plains", "launch", "chair", "above", "iso"]
let VERSIONS: [String: [String]] = ["sky": ["live", "golden", "twilight", "aurora"], "chart": ["sectional", "ifr", "tac", "nightops"], "topo": ["quad", "desert", "alpine", "forest"], "sea": ["harbor", "admiralty", "deep", "arctic"],
    "night": ["red", "amber", "green", "dim"], "frogd": ["drawn", "photo"], "plains": ["wheat", "grass", "corn", "sunflower"]]
let FLYWAY = 5

/// What a widget is set to show: the look, its version, and the time of day if it should not follow the sun.
struct Choice: Equatable {
    var look: Int
    var version: String? = nil
    var sun: Phase? = nil
    /// True when the look came from the look button, which then stays on the widget.
    var button = false

    /// The Flyway from before the widgets had pictures (Original.swift).
    var original: Bool { look == FLYWAY && version == "original" }

    /// The set of pictures this is, such as "plains-corn" or "launch".
    var set: String {
        let k = KEYS[look]
        guard let v = VERSIONS[k] else { return k }
        return k + "-" + (version.flatMap { v.contains($0) ? $0 : nil } ?? v[0])
    }
}
extension Choice {
    /// What was picked in the app's Settings; nil when nothing was, or when it is a look this widget doesn't know.
    init?(_ p: WidgetPick?) {
        guard let p, let i = KEYS.firstIndex(of: p.look) else { return nil }
        self.init(look: i, version: p.version, sun: p.sun.flatMap { Phase(rawValue: $0) })
    }
}

extension Color {
    /// "#rrggbb" or "#rrggbbaa", as the web widget writes its colours.
    init(hex: String) {
        var s = hex
        if s.hasPrefix("#") { s.removeFirst() }
        var v: UInt64 = 0
        Scanner(string: s).scanHexInt64(&v)
        let r, g, b, a: Double
        if s.count == 8 {
            r = Double((v >> 24) & 0xff) / 255; g = Double((v >> 16) & 0xff) / 255; b = Double((v >> 8) & 0xff) / 255; a = Double(v & 0xff) / 255
        } else {
            r = Double((v >> 16) & 0xff) / 255; g = Double((v >> 8) & 0xff) / 255; b = Double(v & 0xff) / 255; a = 1
        }
        self.init(.sRGB, red: r, green: g, blue: b, opacity: a)
    }
}

/// The same colour with another opacity, both as "#rrggbbaa" writes them.
func alpha(_ c: String, _ a: String) -> String { String(c.prefix(7)) + a }

// The pictures and colours that ios/pictures makes from the app's own backgrounds: one for each kind of weather and time of day a look knows.
struct Tint: Decodable { let tx, mut, acc, sun, lo, card, bg: String }
struct PicSet: Decodable { let by: String; let layout: String }
struct Pics: Decodable {
    let sets: [String: PicSet]
    let looks: [String: Tint]

    static let folder = Bundle.main.resourceURL?.appendingPathComponent("Pictures")
    static let all: Pics = {
        guard let f = folder?.appendingPathComponent("looks.json"), let d = try? Data(contentsOf: f), let p = try? JSONDecoder().decode(Pics.self, from: d) else { return Pics(sets: [:], looks: [:]) }
        return p
    }()

    /// The name of the picture for a choice, now: "plains-corn-day-rain".
    static func name(_ c: Choice, _ R: Reading?, dark: Bool) -> String {
        c.set + (all.sets[c.set]?.by ?? "").map { d -> String in
            switch d {
            case "p": return "-" + (c.sun ?? R?.phase ?? .day).rawValue
            case "w": return "-" + (R.map { skyKind($0.cur.code) } ?? .partly).picture
            default: return dark ? "-dark" : "-light"
            }
        }.joined()
    }

    private static let kept = NSCache<NSString, UIImage>()
    /// The picture behind a widget, no larger than it has to be: a widget may use only a little memory. small is a square; wide is 364 by 382, and a medium widget shows the top of it.
    static func image(_ name: String, small: Bool, aspect: Double) -> UIImage? {
        let key = name + (small ? "-small" : "-wide"), id = "\(key) \((aspect * 50).rounded())" as NSString
        if let i = kept.object(forKey: id) { return i }
        guard let f = folder?.appendingPathComponent(key + ".avif"), let s = CGImageSourceCreateWithURL(f as CFURL, [kCGImageSourceShouldCache: false] as CFDictionary), let whole = CGImageSourceCreateImageAtIndex(s, 0, nil) else { return nil }
        let w = whole.width, h = min(whole.height, Int((Double(w) / max(0.2, aspect)).rounded(.up)))
        let form = UIGraphicsImageRendererFormat()
        form.scale = 1; form.opaque = true; form.preferredRange = .standard
        let i = UIGraphicsImageRenderer(size: CGSize(width: w, height: h), format: form).image { _ in UIImage(cgImage: whole).draw(at: .zero) }
        kept.setObject(i, forKey: id)
        return i
    }
}

struct Look {
    enum Layout: String { case arc, scene, frog }
    var tx, mut, acc, sun, lo, card, bg: String
    var layout: Layout
    var picture: String
    /// The original Flyway's colours and hills. Such a look has no picture.
    var old: SunPal? = nil
    /// The chance of rain.
    var rain: String { old?.rain ?? lo }
}

/// The colours, picture and layout of a choice. plain: the phone paints widgets in one colour (a tinted Home Screen), so there is no picture and nothing solid behind the words.
func lookOf(_ c: Choice, _ R: Reading?, dark: Bool, plain: Bool = false) -> Look {
    if c.original { return original(c.sun ?? R?.phase ?? .day, plain: plain) }
    let n = Pics.name(c, R, dark: dark), t = Pics.all.looks[n] ?? Tint(tx: "#ffffff", mut: "#e6ecf2", acc: "#ffc861", sun: "#ffc861", lo: "#9cc8ff", card: "#1d3f6edb", bg: "#1c5aa3")
    let lay = Look.Layout(rawValue: Pics.all.sets[c.set]?.layout ?? "") ?? .scene
    return Look(tx: t.tx, mut: t.mut, acc: t.acc, sun: t.sun, lo: t.lo, card: plain ? "#ffffff24" : t.card, bg: t.bg, layout: lay, picture: n)
}

// Weather icons, as the app uses them.
enum SkyKind {
    case clear, partly, cloud, fog, drizzle, rain, snow, storm
    /// The kind of weather the pictures know it as.
    var picture: String {
        switch self {
        case .clear: return "clear"
        case .partly: return "partly"
        case .cloud: return "cloudy"
        case .fog: return "fog"
        case .drizzle, .rain: return "rain"
        case .snow: return "snow"
        case .storm: return "storm"
        }
    }
}
func skyKind(_ c: Int) -> SkyKind {
    if c == 0 { return .clear }
    if c <= 2 { return .partly }
    if c == 3 { return .cloud }
    if c <= 48 { return .fog }
    if c <= 57 { return .drizzle }
    if white(c) { return .snow }
    if c >= 95 { return .storm }
    return .rain
}
func skyIcon(_ c: Int, _ day: Bool = true) -> String {
    switch skyKind(c) {
    case .clear: return day ? "sun.max" : "moon"
    case .partly: return day ? "cloud.sun" : "cloud.moon"
    case .cloud: return "cloud"
    case .fog: return "cloud.fog"
    case .drizzle, .rain: return "cloud.rain"
    case .snow: return "cloud.snow"
    case .storm: return "cloud.bolt"
    }
}
