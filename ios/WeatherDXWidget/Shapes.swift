import SwiftUI

// The drawing behind each look, in points. A: centre, radius, from and to in degrees, going the way the angles grow (clockwise on screen).
enum Cmd {
    case M(Double, Double), L(Double, Double), C(Double, Double, Double, Double, Double, Double), Q(Double, Double, Double, Double)
    case A(Double, Double, Double, Double, Double), Z
}

func mkPath(_ cmds: [Cmd]) -> Path {
    var p = Path()
    for c in cmds {
        switch c {
        case let .M(x, y): p.move(to: CGPoint(x: x, y: y))
        case let .L(x, y): p.addLine(to: CGPoint(x: x, y: y))
        case let .C(x1, y1, x2, y2, x, y): p.addCurve(to: CGPoint(x: x, y: y), control1: CGPoint(x: x1, y: y1), control2: CGPoint(x: x2, y: y2))
        case let .Q(x1, y1, x, y): p.addQuadCurve(to: CGPoint(x: x, y: y), control: CGPoint(x: x1, y: y1))
        case let .A(cx, cy, r, a0, a1):
            p.addArc(center: CGPoint(x: cx, y: cy), radius: max(0, r), startAngle: .degrees(a0), endAngle: .degrees(a1), clockwise: false)
        case .Z: p.closeSubpath()
        }
    }
    return p
}

struct Drawn: Shape {
    let p: Path
    func path(in rect: CGRect) -> Path { p }
}

func fillView(_ cmds: [Cmd], _ c: String, _ w: Double, _ h: Double, opacity: Double = 1) -> AnyView {
    AnyView(Drawn(p: mkPath(cmds)).fill(Color(hex: c)).opacity(opacity).frame(width: w, height: h, alignment: .topLeading))
}

func strokeView(_ cmds: [Cmd], _ c: String, _ lw: Double, _ w: Double, _ h: Double, round: Bool = true, dash: [CGFloat] = [], opacity: Double = 1) -> AnyView {
    let style = StrokeStyle(lineWidth: lw, lineCap: round ? .round : .butt, dash: dash)
    return AnyView(Drawn(p: mkPath(cmds)).stroke(Color(hex: c), style: style).opacity(opacity).frame(width: w, height: h, alignment: .topLeading))
}

// The Flyway hills of Weather DX: far mountains with snow, near mountains, a hill and two bands of grass.
func hills(_ w: Double, _ h: Double, _ c: [String]) -> AnyView {
    let span = min(2400, 383 * w / h), x0 = 1200 - span / 2
    func X(_ x: Double) -> Double { (x - x0) / span * w }
    func Y(_ y: Double) -> Double { (y - 117) / 383 * h }
    func at(_ k: String, _ x: Double) -> Double {
        let a = Art.land[k]!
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

// The Cloud frog scene, as in the app's Frog valley look, with the middle of the frog's face (561, 480) at fx, fy and s points to a unit.
struct SceneLayer { let key: String; let op: Double; let sw: Double; let ops: [(Character, [Double])] }

let SCN: [SceneLayer] = Art.scene.map { k, op, sw, d in
    var ops: [(Character, [Double])] = []
    var cur: Character? = nil, buf = ""
    func flush() {
        if let c = cur { ops.append((c, buf.split(separator: " ").compactMap { Double($0) })) }
        buf = ""
    }
    for ch in d {
        if "MLCQAZO".contains(ch) { flush(); cur = ch } else { buf.append(ch) }
    }
    flush()
    return SceneLayer(key: k, op: op, sw: sw, ops: ops)
}

func land(_ W: Double, _ H: Double, _ c: [String: String], _ fx: Double, _ fy: Double, _ s: Double) -> AnyView {
    func X(_ x: Double) -> Double { fx + (x - 561) * s }
    func Y(_ y: Double) -> Double { fy + (y - 480) * s }
    func step(_ o: Character, _ v: [Double]) -> [Cmd] {
        switch o {
        case "O": return [.M(X(v[0] + v[2]), Y(v[1])), .A(X(v[0]), Y(v[1]), v[2] * s, 0, 180), .A(X(v[0]), Y(v[1]), v[2] * s, 180, 360)]
        case "A": return [.A(X(v[0]), Y(v[1]), v[2] * s, v[3], v[4])]
        case "M": return [.M(X(v[0]), Y(v[1]))]
        case "L": return [.L(X(v[0]), Y(v[1]))]
        case "C": return [.C(X(v[0]), Y(v[1]), X(v[2]), Y(v[3]), X(v[4]), Y(v[5]))]
        case "Q": return [.Q(X(v[0]), Y(v[1]), X(v[2]), Y(v[3]))]
        default: return [.Z]
        }
    }
    let layers: [(SceneLayer, [Cmd])] = SCN.map { l in (l, l.ops.flatMap { step($0.0, $0.1) }) }
    return AnyView(ZStack(alignment: .topLeading) {
        ForEach(0..<layers.count, id: \.self) { j in
            let (l, d) = layers[j]
            if l.sw > 0 {
                strokeView(d, c[l.key] ?? "#000000", l.sw * s, W, H, opacity: l.op)
            } else {
                fillView(d, c[l.key] ?? "#000000", W, H, opacity: l.op)
            }
        }
    }
    .frame(width: W, height: H, alignment: .topLeading)
    .accessibilityLabel("A cloud shaped like a frog over a green river gorge"))
}

// The sun's path, as on the Today page: a dashed arc, the way it has come, the sun (or the moon by night) where it is now.
func sunArc(_ w: Double, _ h: Double, _ R: Reading, _ L: Look) -> AnyView {
    let cx = w / 2, cy = h - 4, r = min(w / 2 - 8, h - 12)
    let a = Double.pi * (1 + R.p)
    let px = cx + r * cos(a), py = cy + r * sin(a)
    return AnyView(ZStack(alignment: .topLeading) {
        strokeView([.M(0.02 * w, cy), .L(0.98 * w, cy)], alpha(L.tx, "4D"), 1, w, h, round: false)
        strokeView([.M(cx - r, cy), .A(cx, cy, r, 180, 360)], alpha(L.tx, "73"), 1.5, w, h, round: false, dash: [2, 4])
        if R.p > 0.01 {
            strokeView([.M(cx - r, cy), .A(cx, cy, r, 180, 180 + 180 * R.p)], L.acc, 2.5, w, h)
        }
        if R.up {
            Circle().fill(Color(hex: L.sun)).frame(width: 22, height: 22).opacity(0.3).offset(x: px - 11, y: py - 11)
        }
        Circle().fill(Color(hex: R.up ? L.sun : L.tx)).frame(width: 12, height: 12).offset(x: px - 6, y: py - 6)
    }
    .frame(width: w, height: h, alignment: .topLeading)
    .accessibilityLabel(R.up ? "The sun's path today" : "The night until sunrise"))
}

// The drawing behind each paper look, as in the app (contours, a VOR rose, depth lines and a compass rose), and a Sky that shows the weather of the hour.
func rnd(_ n: Double) -> Double { let v = sin(n * 12.9898 + 78.233) * 43758.5453; return v - floor(v) }
func rad(_ d: Double) -> Double { d * .pi / 180 }
func ring(_ cx: Double, _ cy: Double, _ r: Double) -> [Cmd] { [.M(cx + r, cy), .A(cx, cy, r, 0, 180), .A(cx, cy, r, 180, 360)] }
func rose(_ cx: Double, _ cy: Double, _ r: Double, _ step: Int) -> [Cmd] {
    var d = ring(cx, cy, r) + ring(cx, cy, r * 0.8)
    for a in stride(from: 0, to: 360, by: step) {
        let t = rad(Double(a - 90)), r0 = a % 30 != 0 ? r * 0.92 : r * 0.82
        d += [.M(cx + r0 * cos(t), cy + r0 * sin(t)), .L(cx + r * cos(t), cy + r * sin(t))]
    }
    return d
}
func star(_ cx: Double, _ cy: Double, _ r: Double) -> [Cmd] {
    (0..<8).map { j -> Cmd in
        let t = rad(Double(j * 45 - 90)), q = j % 2 == 1 ? r * 0.22 : r
        return j == 0 ? .M(cx + q * cos(t), cy + q * sin(t)) : .L(cx + q * cos(t), cy + q * sin(t))
    } + [.Z]
}
func loop(_ cx: Double, _ cy: Double, _ r: Double, _ s: Double) -> [Cmd] {
    (0...32).map { j -> Cmd in
        let t = Double(j) / 32 * 2 * .pi
        let q = r * (1 + 0.13 * sin(3 * t + s) + 0.07 * sin(5 * t + 2 * s))
        let x = cx + q * cos(t) * 1.25, y = cy + q * sin(t)
        return j == 0 ? .M(x, y) : .L(x, y)
    } + [.Z]
}
func wave(_ y0: Double, _ amp: Double, _ ph: Double, _ W: Double) -> [Cmd] {
    (0...24).map { j -> Cmd in
        let x = Double(j) / 24
        let y = y0 + amp * sin(x * 5.2 + ph) + amp * 0.5 * sin(x * 11 + ph * 2)
        return j == 0 ? .M(x * W, y) : .L(x * W, y)
    }
}
func cloudShape(_ cx: Double, _ cy: Double, _ s: Double) -> [Cmd] {
    ring(cx - 0.9 * s, cy, 0.55 * s) + ring(cx - 0.15 * s, cy - 0.3 * s, 0.8 * s) + ring(cx + 0.7 * s, cy, 0.6 * s)
        + [.M(cx - 0.9 * s, cy), .L(cx + 0.7 * s, cy), .L(cx + 0.7 * s, cy + 0.6 * s), .L(cx - 0.9 * s, cy + 0.55 * s), .Z]
}

func scene(_ i: Int, _ R: Reading?, _ W: Double, _ H: Double, _ L: Look, _ hour: Int) -> AnyView? {
    let m = min(W, H)
    var out: [AnyView] = []
    func line(_ d: [Cmd], _ c: String, _ lw: Double, dash: [CGFloat] = []) { out.append(strokeView(d, c, lw, W, H, dash: dash)) }
    func all() -> AnyView {
        let views = out
        return AnyView(ZStack(alignment: .topLeading) { ForEach(0..<views.count, id: \.self) { views[$0] } }.frame(width: W, height: H, alignment: .topLeading))
    }
    if i == 2 {
        let a = (W * 0.8, H * 0.76, 0.08 * m, 0.6), b = (W * 0.1, H * 0.12, 0.07 * m, 2.1)
        func rings(_ h: (Double, Double, Double, Double), _ ks: [Double]) -> [Cmd] { ks.flatMap { k in loop(h.0, h.1, h.2 * k, h.3 + k * 0.2) } }
        line(rings(a, [1, 2, 4, 5, 7]), alpha(L.acc, "1A"), 1.25)
        line(rings(b, [1, 2, 4]), alpha(L.acc, "1A"), 1.25)
        line(rings(a, [3, 6]) + rings(b, [3]), alpha(L.acc, "1E"), 2)
        return all()
    }
    if i == 3 {
        let r = 0.27 * m, cx = W * 0.8, cy = H * 0.68
        var dots: [Cmd] = []
        for j in 0..<14 {
            let x: Double = W * rnd(Double(j + 3))
            let y: Double = H * (0.3 + 0.65 * rnd(Double(j + 40)))
            dots += ring(x, y, 1.5)
        }
        line(wave(H * 0.6, 7, 0.4, W) + wave(H * 0.88, 6, 2.2, W), alpha(L.lo, "1E"), 1.5)
        line(wave(H * 0.74, 7, 1.3, W), alpha(L.lo, "1E"), 1.5, dash: [4, 4])
        line(dots, alpha(L.lo, "1E"), 1.5)
        line(rose(cx, cy, r, 10), alpha(L.lo, "1E"), 1.5)
        line(star(cx, cy, r * 0.7), alpha(L.lo, "1E"), 1.5)
        return all()
    }
    if i == 1 {
        let r = 0.4 * m, cx = W * 0.7, cy = H * 0.62, far = 2 * max(W, H)
        func way(_ a: Double) -> [Cmd] { let t = rad(a); return [.M(cx + r * cos(t), cy + r * sin(t)), .L(cx + far * cos(t), cy + far * sin(t))] }
        line([200.0, 325, 75].flatMap(way), alpha(L.lo, "1E"), 2)
        line(ring(W * 0.08, H * 0.14, 0.3 * m), alpha(L.acc, "1E"), 2.5, dash: [6, 5])
        line(rose(cx, cy, r, 10) + [.M(cx, cy - r * 1.14), .L(cx - 5, cy - r * 1.02), .L(cx + 5, cy - r * 1.02), .Z], alpha(L.lo, "1E"), 1.5)
        return all()
    }
    if i != 0 { return nil }

    // Sky: the weather of this hour, drawn. The sun's rays by day, stars by night that change each hour, clouds that drift, rain, snow, fog or lightning.
    let k = R.map { skyKind($0.cur.code) } ?? .clear, up = R?.up ?? true, ph = R?.phase ?? .day
    if ph == .dawn {
        line((0..<4).flatMap { j -> [Cmd] in let y = (0.86 + Double(j) * 0.035) * H; return [.M(0, y), .L(W, y)] }, "#FFC8611E", 3)
    }
    if k == .clear || k == .partly {
        if up && ph != .dawn {
            let f = 1.6 * max(W, H)
            line((0..<6).flatMap { j -> [Cmd] in
                let t = rad(Double(100 + j * 13 + (hour % 4) * 2))
                return [.M(W + 20 * cos(t), -20 + 20 * sin(t)), .L(W + f * cos(t), -20 + f * sin(t))]
            }, "#FFC8611C", 12)
        }
        if !up {
            func s(_ j: Int, _ z: Double) -> [Cmd] {
                let x = W * rnd(Double(j)), y = H * 0.7 * rnd(Double(j + 50))
                return [.M(x - z, y), .L(x + z, y), .M(x, y - z), .L(x, y + z)]
            }
            let ids = Array(0..<28)
            line(ids.filter { ($0 + hour) % 3 != 0 }.flatMap { s($0, 2) }, "#FFFFFF1A", 1.5)
            line(ids.filter { ($0 + hour) % 3 == 0 }.flatMap { s($0, 3.5) }, "#FFFFFF1E", 2.5)
        }
    }
    if k != .clear {
        let big = k != .partly, n = big ? 3 : 2
        let size: Double = m * (big ? 0.17 : 0.13)
        var d: [Cmd] = []
        for j in 0..<n {
            let fj = Double(j)
            let cx: Double = W * (0.18 + fj * 0.36 + 0.1 * rnd(fj + 7))
            let cy: Double = H * (0.14 + 0.1 * rnd(fj + 9))
            d += cloudShape(cx, cy, size)
        }
        out.append(AnyView(fillView(d, big ? "#00000024" : "#FFFFFF14", W, H).offset(x: Double(hour % 5 - 2) * W * 0.05)))
    }
    if k == .fog {
        var mist: [Cmd] = []
        for (j, y) in [0.35, 0.5, 0.65, 0.8, 0.95].enumerated() { mist += wave(H * y, 4, Double(j + hour), W) }
        line(mist, "#FFFFFF1E", 4)
    }
    if k == .drizzle || k == .rain || k == .storm {
        let n = k == .drizzle ? 12 : 26, len: Double = k == .drizzle ? 8 : 16
        line((0..<n).flatMap { j -> [Cmd] in
            let x = W * rnd(Double(j + hour * 31)), y = H * (0.28 + 0.7 * rnd(Double(j * 3 + hour * 17)))
            return [.M(x, y), .L(x - len * 0.35, y + len)]
        }, "#9CC8FF1E", 2.5)
    }
    if k == .snow {
        var flakes: [Cmd] = []
        for j in 0..<20 {
            let x: Double = W * rnd(Double(j + hour * 31))
            let y: Double = H * (0.28 + 0.7 * rnd(Double(j * 3 + hour * 17)))
            flakes += ring(x, y, 2)
        }
        line(flakes, "#FFFFFF1E", 2)
    }
    if k == .storm {
        let x = W * (0.55 + 0.25 * rnd(Double(hour))), y = H * 0.22, s = m * 0.12
        line([.M(x, y), .L(x - 0.35 * s, y + 0.9 * s), .L(x + 0.05 * s, y + 0.85 * s), .L(x - 0.3 * s, y + 1.8 * s)], "#FFC8611E", 4)
    }
    return out.isEmpty ? nil : all()
}
