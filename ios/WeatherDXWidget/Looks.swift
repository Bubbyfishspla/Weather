import SwiftUI

// The looks of Weather DX, in the app's order. Flyway and Cloud frog follow the sun: dawn, day and night, in light and dark mode alike.
let NAMES = ["Sky", "Flight chart", "Topo map", "Nautical chart", "Night vision", "Flyway", "Cloud frog"]
let FLYWAY = 5, FROG = 6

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

func alpha(_ c: String, _ a: String) -> String { String(c.prefix(7)) + a }

func mix(_ a: String, _ b: String, _ k: Double) -> String {
    func hx(_ s: String) -> [Int] {
        let t = Array(s.dropFirst())
        return [0, 2, 4].map { Int(String(t[$0...$0 + 1]), radix: 16) ?? 0 }
    }
    let x = hx(a), y = hx(b)
    return "#" + (0..<3).map { i -> String in
        let v = Int((Double(x[i]) + Double(y[i] - x[i]) * k).rounded())
        let s = String(v, radix: 16)
        return s.count < 2 ? "0" + s : s
    }.joined()
}

struct Look {
    var bg: [String]
    var tx, soft, mut, acc, sun, lo, rain, card: String
    var land: [String]? = nil
    var veil: String? = nil
    var sc: [String: String]? = nil
}

struct SunPal { let bg: [String]; let tx, mut, acc, sun, lo, rain, card: String; var land: [String]? = nil; var veil: String? = nil; var sc: [String: String]? = nil }

let FLY: [Phase: SunPal] = [
    .dawn: SunPal(bg: ["#cfc7ec", "#ebc7e0", "#ffd2c4", "#ffe8c6"], tx: "#2c1f3a", mut: "#584666", acc: "#a33a68", sun: "#d98a1c", lo: "#3a6aa8", rain: "#30598f", card: "#f8eaf6c2",
                  land: ["#d6c6e8", "#fbf0f6", "#c0abd8", "#aa95c6", "#a39fc4", "#908bb6"]),
    .day: SunPal(bg: ["#b7daf2", "#d2eaf8", "#e8f5f1", "#f3f8e6"], tx: "#14304a", mut: "#41586e", acc: "#b2435a", sun: "#de9612", lo: "#2a6fb0", rain: "#245f99", card: "#e8f4fdc2",
                 land: ["#bcd5e8", "#f7fcff", "#a4c3d8", "#9cc6a8", "#acd59c", "#93c485"]),
    .night: SunPal(bg: ["#2a2b5a", "#3c3b77", "#5c5592", "#7868a2"], tx: "#f4f1ff", mut: "#cbc4e8", acc: "#ffc2dc", sun: "#ffe2a1", lo: "#9cc8ff", rain: "#9cc8ff", card: "#242252a3",
                   land: ["#504c8e", "#6a65a6", "#433f80", "#37336f", "#2d2a60", "#252253"]),
]

// Cloud frog's skies and scene, from the app's Frog valley look. The veil pales the forest under the words, as in the app.
let FROGP: [Phase: SunPal] = [
    .dawn: SunPal(bg: ["#cfc0e6", "#f2c8d2", "#ffe2c4"], tx: "#2c1f3a", mut: "#584666", acc: "#a33a68", sun: "#d98a1c", lo: "#3a6aa8", rain: "#30598f", card: "#f8eaf6c2", veil: "#fff0ec",
                  sc: ["cl": "#fff4f0", "cs": "#efd0d8", "fc": "#fff0ea", "fs": "#e3c6c6", "fe": "#cdabb0", "fp": "#57435e", "fm": "#b48c94", "tr": "#3d4d4a", "g2": "#4d6455", "g1": "#6c8867",
                       "h1": "#9cb07b", "h0": "#c4c899", "rk": "#dcc4bb", "rks": "#bba19c", "rv": "#e8b8b0", "rh": "#ffe3d8"]),
    .day: SunPal(bg: ["#5fa8e6", "#9fd0f2", "#cfe9f7"], tx: "#14304a", mut: "#41586e", acc: "#2c7240", sun: "#de9612", lo: "#2a6fb0", rain: "#245f99", card: "#e8f4fdc2", veil: "#ecf6fa",
                 sc: ["cl": "#ffffff", "cs": "#d9e6f1", "fc": "#f4f2ee", "fs": "#cdc6ba", "fe": "#b2ab9f", "fp": "#4a535c", "fm": "#958c7f", "tr": "#2c5a3c", "g2": "#3b7049", "g1": "#5c9450",
                      "h1": "#86b55f", "h0": "#acd083", "rk": "#c2bba8", "rks": "#a39c8a", "rv": "#7fa7ae", "rh": "#d3ecef"]),
    .night: SunPal(bg: ["#1b2647", "#2b3a66", "#3e5584"], tx: "#f4f1ff", mut: "#cbc4e8", acc: "#9be28f", sun: "#ffe2a1", lo: "#9cc8ff", rain: "#9cc8ff", card: "#1b2647a3", veil: "#0e142a",
                   sc: ["cl": "#3b4b7c", "cs": "#2f3d68", "fc": "#6f7cab", "fs": "#56628f", "fe": "#465180", "fp": "#161c38", "fm": "#333e6b", "tr": "#0e1a2a", "g2": "#142538", "g1": "#1b3045",
                        "h1": "#233d56", "h0": "#2d4a66", "rk": "#3d4967", "rks": "#303a55", "rv": "#3c5684", "rh": "#8ea8d6"]),
]

/// The paper looks: (light, dark) for each colour, except Night vision, which is the same in both.
struct PlainPal { let bg, card, tx, mut, acc, sun, lo: (String, String) }
let PLAIN: [Int: PlainPal] = [
    1: PlainPal(bg: ("#eceee3", "#111a25"), card: ("#f8f9f3", "#1a2532"), tx: ("#15233b", "#e7eef7"), mut: ("#4a5769", "#a5b4c7"), acc: ("#a3196f", "#e65aab"), sun: ("#de9800", "#f2b51f"), lo: ("#1a5aa6", "#6aa9ff")),
    2: PlainPal(bg: ("#e3e8d6", "#192017"), card: ("#eef1e5", "#232c20"), tx: ("#212a1b", "#eef0e5"), mut: ("#4c5742", "#b2bba3"), acc: ("#a24e19", "#e88b4e"), sun: ("#d69200", "#f0b429"), lo: ("#2370b0", "#70b4ec")),
    3: PlainPal(bg: ("#f4f7f2", "#08182a"), card: ("#ffffff", "#11243a"), tx: ("#10263a", "#e4f1fb"), mut: ("#435a6e", "#9fb8cc"), acc: ("#b51f72", "#ff6fb5"), sun: ("#c98a00", "#ffd166"), lo: ("#2a6fb0", "#6cc0ff")),
    4: PlainPal(bg: ("#000000", "#000000"), card: ("#1c0906", "#1c0906"), tx: ("#ff5c45", "#ff5c45"), mut: ("#e6533e", "#e6533e"), acc: ("#ff5c45", "#ff5c45"), sun: ("#ff5c45", "#ff5c45"), lo: ("#ff5c45", "#ff5c45")),
]

// The Sky look takes the colour of the weather, as the app does.
func skyPair(_ R: Reading?) -> [String] {
    let c = R?.cur.code ?? 0
    if c >= 95 { return ["#171a28", "#3a3350"] }
    if c >= 51 { return ["#1c2b42", "#33506e"] }
    if c >= 3 { return ["#343f4c", "#566373"] }
    if let r = R, r.phase == .dawn { return ["#2a2a5c", "#9a4526"] }
    if let r = R, !r.up { return ["#0a1230", "#1b2756"] }
    return ["#12468c", "#1f5ea6"]
}

func lookOf(_ i: Int, _ R: Reading?, dark: Bool) -> Look {
    if i == FLYWAY || i == FROG {
        let ph = R?.phase ?? .day
        let a = (i == FROG ? FROGP : FLY)[ph]!
        return Look(bg: a.bg, tx: a.tx, soft: a.tx, mut: a.mut, acc: a.acc, sun: a.sun, lo: a.lo, rain: a.rain, card: a.card,
                    land: i == FLYWAY ? a.land : nil, veil: i == FROG ? a.veil : nil, sc: i == FROG ? a.sc : nil)
    }
    if i == 0 {
        let s = skyPair(R)
        return Look(bg: s, tx: "#FFFFFF", soft: "#FFFFFFD1", mut: "#FFFFFFD1", acc: "#FFC861", sun: "#FFC861", lo: "#9CC8FF", rain: "#9CC8FF",
                    card: mix(mix(s[0], s[1], 0.5), "#FFFFFF", 0.12))
    }
    let p = PLAIN[i] ?? PLAIN[1]!
    func pick(_ v: (String, String)) -> String { dark ? v.1 : v.0 }
    return Look(bg: [pick(p.bg)], tx: pick(p.tx), soft: pick(p.mut), mut: pick(p.mut), acc: pick(p.acc), sun: pick(p.sun), lo: pick(p.lo), rain: pick(p.lo), card: pick(p.card))
}

// Weather words and icons, as the app uses them.
func white(_ c: Int) -> Bool { (c >= 71 && c <= 77) || c == 85 || c == 86 }
func word(_ c: Int) -> String {
    c == 0 ? "Clear" : c == 1 ? "Mostly clear" : c == 2 ? "Partly cloudy" : c == 3 ? "Overcast" : c <= 48 ? "Fog" : c <= 57 ? "Drizzle"
        : c <= 67 ? "Rain" : c <= 77 ? "Snow" : c <= 82 ? "Showers" : c <= 86 ? "Snow showers" : "Thunderstorm"
}
enum SkyKind { case clear, partly, cloud, fog, drizzle, rain, snow, storm }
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
