import SwiftUI

// The sun's path and the line of temperatures, drawn in points. A: centre, radius, from and to in degrees, going the way the angles grow (clockwise on screen).
enum Cmd {
    case M(Double, Double), L(Double, Double)
    case A(Double, Double, Double, Double, Double), Z
}

func mkPath(_ cmds: [Cmd]) -> Path {
    var p = Path()
    for c in cmds {
        switch c {
        case let .M(x, y): p.move(to: CGPoint(x: x, y: y))
        case let .L(x, y): p.addLine(to: CGPoint(x: x, y: y))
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

func strokeView(_ cmds: [Cmd], _ c: String, _ lw: Double, _ w: Double, _ h: Double, round: Bool = true, dash: [CGFloat] = [], opacity: Double = 1) -> AnyView {
    let style = StrokeStyle(lineWidth: lw, lineCap: round ? .round : .butt, dash: dash)
    return AnyView(Drawn(p: mkPath(cmds)).stroke(Color(hex: c), style: style).opacity(opacity).frame(width: w, height: h, alignment: .topLeading))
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
