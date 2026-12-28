import SwiftUI

// The Flyway widget as it was before the widgets got the app's own backgrounds: the version "Original" of Flyway.
// It is drawn here and has no pictures. It follows the sun and not the weather, as it always did. Leave it as it is: the owner asked for it back.
struct SunPal { let bg: [String]; let tx, mut, acc, sun, lo, rain, card: String; let land: [String] }

let ORIGINAL: [Phase: SunPal] = [
    .dawn: SunPal(bg: ["#cfc7ec", "#ebc7e0", "#ffd2c4", "#ffe8c6"], tx: "#2c1f3a", mut: "#584666", acc: "#a33a68", sun: "#d98a1c", lo: "#3a6aa8", rain: "#30598f", card: "#f8eaf6c2",
                  land: ["#d6c6e8", "#fbf0f6", "#c0abd8", "#aa95c6", "#a39fc4", "#908bb6"]),
    .day: SunPal(bg: ["#b7daf2", "#d2eaf8", "#e8f5f1", "#f3f8e6"], tx: "#14304a", mut: "#41586e", acc: "#b2435a", sun: "#de9612", lo: "#2a6fb0", rain: "#245f99", card: "#e8f4fdc2",
                 land: ["#bcd5e8", "#f7fcff", "#a4c3d8", "#9cc6a8", "#acd59c", "#93c485"]),
    .night: SunPal(bg: ["#2a2b5a", "#3c3b77", "#5c5592", "#7868a2"], tx: "#f4f1ff", mut: "#cbc4e8", acc: "#ffc2dc", sun: "#ffe2a1", lo: "#9cc8ff", rain: "#9cc8ff", card: "#242252a3",
                   land: ["#504c8e", "#6a65a6", "#433f80", "#37336f", "#2d2a60", "#252253"]),
]

func original(_ ph: Phase, plain: Bool) -> Look {
    let p = ORIGINAL[ph] ?? ORIGINAL[.day]!
    return Look(tx: p.tx, mut: p.mut, acc: p.acc, sun: p.sun, lo: p.lo, card: plain ? "#ffffff24" : p.card, bg: p.bg[0], layout: .arc, picture: "", old: p)
}

/// Far mountains, near mountains, a hill and two bands of grass, sampled every 40 units of a 2400 x 500 scene.
private let LAND: [String: [Double]] = [
    "m1": [301,294,241,223,205,234,268,298,348,312,272,236,172,158,190,220,274,320,355,307,271,232,226,269,309,324,270,228,191,134,117,148,178,229,279,320,291,268,217,186,236,246,296,333,267,243,189,150,166,178,239,287,317,321,284,236,208,236,254,295,347],
    "m2": [264,295,322,359,394,408,371,335,287,266,249,292,338,367,410,421,380,349,316,273,325,344,379,377,324,303,270,253,298,336,370,417,384,348,323,280,279,317,347,388,356,305,289,244,252,278,312,357,395,381,338,312,278,280,305,341,382,361,316,274,258],
    "h1": [356,363,366,364,359,355,353,350,347,341,333,328,328,331,335,337,335,333,332,334,335,334,329,323,319,320,324,330,334,336,339,345,353,360,363,360,356,351,349,350,349,347,342,339,341,345,350,351,348,342,338,335,333,330,325,318,314,314,320,326,332],
    "g1": [412,414,413,408,402,399,398,395,390,382,377,375,376,377,376,375,376,379,385,388,389,387,387,389,391,391,388,385,385,388,391,394,394,395,399,406,412,415,415,415,417,419,420,416,411,405,403,402,400,396,391,389,391,394,395,393,391,390,392,393,392],
    "g2": [458,458,458,456,455,454,454,455,456,458,460,462,463,462,460,457,453,448,444,441,439,437,437,437,439,441,442,442,442,441,438,437,435,434,435,437,439,443,448,452,456,459,460,461,460,458,457,455,454,454,455,456,458,460,460,460,459,456,452,448,443],
]

private func fillView(_ cmds: [Cmd], _ c: String, _ w: Double, _ h: Double) -> AnyView {
    AnyView(Drawn(p: mkPath(cmds)).fill(Color(hex: c)).frame(width: w, height: h, alignment: .topLeading))
}

/// Far mountains with snow, near mountains, a hill and two bands of grass.
func hills(_ w: Double, _ h: Double, _ c: [String]) -> AnyView {
    let span = min(2400, 383 * w / h), x0 = 1200 - span / 2
    func X(_ x: Double) -> Double { (x - x0) / span * w }
    func Y(_ y: Double) -> Double { (y - 117) / 383 * h }
    func at(_ k: String, _ x: Double) -> Double {
        let a = LAND[k]!
        let j = min(59, Int(floor(x / 40)))
        let u = x / 40 - Double(j)
        return a[j] + (a[j + 1] - a[j]) * u
    }
    var xs: [Double] = [x0]
    var x = ceil(x0 / 40) * 40
    while x < x0 + span { if x > x0 { xs.append(x) }; x += 40 }
    xs.append(x0 + span)
    func ridge(_ k: String) -> [Cmd] { xs.enumerated().map { n, x in n == 0 ? Cmd.M(X(x), Y(at(k, x))) : Cmd.L(X(x), Y(at(k, x))) } }
    func layer(_ k: String) -> [Cmd] { ridge(k) + [.L(w, h), .L(0, h), .Z] }
    let back: [Cmd] = xs.reversed().enumerated().map { n, x in
        Cmd.L(X(x), Y(max(at("m1", x), 196 + (n % 2 == 1 ? 12 : 0))))
    }
    let snow = ridge("m1") + back + [.Z]
    let layers = [layer("m1"), snow, layer("m2"), layer("h1"), layer("g1"), layer("g2")]
    return AnyView(ZStack(alignment: .topLeading) {
        ForEach(0..<layers.count, id: \.self) { j in fillView(layers[j], c[j], w, h) }
    }.frame(width: w, height: h))
}
