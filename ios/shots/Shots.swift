// Scratch only, never merged: draws the widget's own Lock Screen views in Apple's iPhone simulator, over made-up photos, with made-up weather.
import SwiftUI
import WidgetKit

let T0: MS = (Date().ms / 60_000).rounded() * 60_000, HR: MS = 3_600_000
func made(_ temp: Double, _ code: Int, _ lo: Double, _ hi: Double, _ pop: Int, day: Bool = true, age: Double = 0, warn: String? = nil) -> WX {
    let t = T0 - age * HR
    let hours = (0..<31).map { Hour(at: t + Double($0) * HR, temp: temp + 8 * sin(Double($0) / 24 * 6.28), code: code, day: day, pop: pop) }
    let days = (0..<10).map { d -> Day in let at = t + (Double(d) * 24 - 12) * HR; return Day(at: at, hi: hi - Double(d), lo: lo - Double(d), code: code, pop: pop, rise: at + 7 * HR, set: at + 17 * HR) }
    return WX(at: t, zone: "America/Chicago", temp: temp, feel: temp, code: code, hours: hours, days: days, warns: warn.map { [Warn(name: $0, from: 0, to: T0 * 2)] })
}
func views(_ w: WX?, c: Bool = false, err: Bool = false) -> LockViews { LockViews(f: Lock(w, now: T0, celsius: c), loadError: err) }
let night = made(52, 0, 47, 61, 10, day: false)

struct Rand { var s: UInt64; mutating func next() -> Double { s = s &* 6364136223846793005 &+ 1442695040888963407; return Double(s >> 33) / Double(1 << 31) } }

// A made-up forest on a snowy slope, drawn here: dark and busy like a photo, or bright.
struct Forest: View {
    var light = false
    var body: some View {
        Canvas { g, z in
            var r = Rand(s: 11)
            let top = light ? Color(red: 0.70, green: 0.77, blue: 0.86) : Color(red: 0.17, green: 0.21, blue: 0.28)
            let low = light ? Color(red: 0.88, green: 0.91, blue: 0.95) : Color(red: 0.06, green: 0.08, blue: 0.12)
            g.fill(Path(CGRect(origin: .zero, size: z)), with: .linearGradient(Gradient(colors: [top, low]), startPoint: .zero, endPoint: CGPoint(x: 0, y: z.height)))
            for _ in 0..<9 {
                let y = r.next() * z.height, h = 8 + r.next() * 34
                var p = Path(); p.move(to: CGPoint(x: -20, y: y + 150)); p.addLine(to: CGPoint(x: z.width + 20, y: y - 110)); p.addLine(to: CGPoint(x: z.width + 20, y: y - 110 + h)); p.addLine(to: CGPoint(x: -20, y: y + 150 + h * 0.4)); p.closeSubpath()
                g.fill(p, with: .color(Color(red: 0.78, green: 0.84, blue: 0.92).opacity(light ? 0.9 : 0.55)))
            }
            let n = light ? 420 : 1500
            for i in 0..<n {
                let y = Double(i) / Double(n) * (z.height + 60), x = r.next() * (z.width + 20) - 10, h = 20 + r.next() * 34, w = h * 0.27, k = r.next()
                var t = Path()
                for j in 0..<5 {
                    let a = Double(j) / 5, b = Double(j + 1) / 5 + 0.08
                    t.move(to: CGPoint(x: x, y: y - h + a * h)); t.addLine(to: CGPoint(x: x + w * b / 1.1, y: y - h + b * h)); t.addLine(to: CGPoint(x: x - w * b / 1.1, y: y - h + b * h)); t.closeSubpath()
                }
                let c = light ? Color(red: 0.42 + 0.2 * k, green: 0.50 + 0.2 * k, blue: 0.58 + 0.2 * k) : Color(red: 0.05 + 0.11 * k, green: 0.07 + 0.13 * k, blue: 0.10 + 0.16 * k)
                g.fill(t, with: .color(c))
                if k > 0.6 { g.fill(Path(ellipseIn: CGRect(x: x - w * 0.3, y: y - h * 0.55, width: w * 0.5, height: 2.4)), with: .color(.white.opacity(light ? 0.8 : 0.35))) }
            }
        }.ignoresSafeArea()
    }
}

struct LockPage<I: View, R: View, C: View>: View {
    var light = false
    let inline: I, wide: R, round: C
    var body: some View {
        ZStack(alignment: .top) {
            Forest(light: light)
            VStack(spacing: 0) {
                inline.font(.system(size: 17, weight: .semibold)).frame(width: 234, height: 26).padding(.top, 78)
                Text("9:41").font(.system(size: 96, weight: .semibold, design: .rounded)).frame(height: 100)
                HStack(spacing: 16) { wide.frame(width: 160, height: 72); round.frame(width: 72, height: 72) }.padding(.top, 10)
            }
        }.foregroundStyle(.white)
    }
}
func oldPage(light: Bool) -> some View { let v = OldLockViews(f: Lock(night, now: T0, celsius: false), loadError: false); return LockPage(light: light, inline: v.inline, wide: v.rectangular, round: v.circular) }
func newPage(light: Bool) -> some View { let v = views(night); return LockPage(light: light, inline: v.inline, wide: v.rectangular, round: v.circular) }

// The same three lines with other weights, to choose from.
struct Weights: View {
    let f = Lock(night, now: T0, celsius: false)!
    func one(_ name: String, _ t: Font.Weight, _ s: Font.Weight, _ h: Font.Weight, _ r: Font.Weight) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(name).font(.system(size: 10)).opacity(0.7)
            VStack(alignment: .leading, spacing: 0) {
                HStack(spacing: 5) { Image(systemName: "moon.fill").font(.system(size: 17)); Text("\(f.temp)°").font(.system(size: 20, weight: t)) }
                Text(f.sky).font(.system(size: 16, weight: s))
                (Text(f.range).fontWeight(h) + Text("  " + (f.chance ?? "")).fontWeight(r)).font(.system(size: 16)).lineLimit(1).minimumScaleFactor(0.65)
            }.frame(width: 160, height: 72, alignment: .leading)
        }
    }
    var body: some View {
        ZStack(alignment: .top) {
            Forest()
            VStack(alignment: .leading, spacing: 14) {
                one("1", .medium, .regular, .regular, .regular)
                one("2", .semibold, .regular, .regular, .regular)
                one("3", .semibold, .regular, .medium, .regular)
                one("4", .semibold, .regular, .medium, .medium)
                one("5", .semibold, .medium, .medium, .medium)
                one("6", .semibold, .regular, .semibold, .regular)
            }.padding(.top, 60)
        }.foregroundStyle(.white)
    }
}

struct Case: View {
    let name: String, v: LockViews
    var w: Double = 160
    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(name).font(.system(size: 10)).opacity(0.7)
            HStack(spacing: 12) {
                v.rectangular.frame(width: w, height: 72).border(Color.white.opacity(0.18), width: 0.5)
                v.circular.frame(width: 72, height: 72).border(Color.white.opacity(0.18), width: 0.5)
            }
        }
    }
}

struct Cases: View {
    let list: [Case]
    var body: some View {
        ZStack(alignment: .top) {
            Forest()
            VStack(alignment: .leading, spacing: 5) { ForEach(list.indices, id: \.self) { list[$0] } }.padding(.top, 60)
        }.foregroundStyle(.white)
    }
}

struct Inlines: View {
    let all: [(String, LockViews)]
    var body: some View {
        ZStack(alignment: .top) {
            Forest()
            VStack(spacing: 6) {
                ForEach(all.indices, id: \.self) { i in
                    Text(all[i].0).font(.system(size: 10)).opacity(0.7)
                    ForEach([257.0, 234, 200, 150, 90], id: \.self) { w in
                        all[i].1.inline.font(.system(size: 17, weight: .semibold)).frame(width: w, height: 24).border(Color.white.opacity(0.18), width: 0.5)
                    }
                }
            }.padding(.top, 60)
        }.foregroundStyle(.white)
    }
}

@main struct Shots: App {
    var page: String { ProcessInfo.processInfo.arguments.last ?? "" }
    var body: some Scene {
        WindowGroup {
            Group {
                switch page {
                case "before": oldPage(light: false)
                case "after": newPage(light: false)
                case "light-before": oldPage(light: true)
                case "light-after": newPage(light: true)
                case "weights": Weights()
                case "cases1": Cases(list: [
                    Case(name: "three digits", v: views(made(104, 0, 81, 110, 0))),
                    Case(name: "below zero, longest words", v: views(made(-12, 56, -22, -10, 100))),
                    Case(name: "above the forecast high", v: views(made(95, 95, 70, 88, 80))),
                    Case(name: "below the forecast low", v: views(made(40, 2, 45, 60, 20, day: false))),
                    Case(name: "smaller phone, 141 wide", v: views(made(28, 86, 18, 31, 100)), w: 141),
                    Case(name: "severe warning", v: views(made(79, 95, 70, 88, 100, warn: "Severe Thunderstorm Warning")))])
                case "cases2": Cases(list: [
                    Case(name: "no forecast yet, still loading", v: views(nil)),
                    Case(name: "could not load", v: views(nil, err: true)),
                    Case(name: "two hours old", v: views(made(72, 3, 64, 88, 40, age: 2.3))),
                    Case(name: "Celsius", v: views(made(72, 1, 50, 88, 5), c: true)),
                    Case(name: "Celsius, below zero", v: views(made(-12, 75, -22, 10, 95), c: true)),
                    Case(name: "chance unknown", v: views(made(72, 2, 64, 88, -1)))])
                case "inline": Inlines(all: [("usual", views(night)), ("longest", views(made(-12, 75, -22, -10, 100))), ("none", views(nil))])
                default: Text(page)
                }
            }
            .environment(\.colorScheme, .dark)
            .statusBarHidden().persistentSystemOverlays(.hidden)
        }
    }
}
