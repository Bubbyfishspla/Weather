// Scratch only, never merged: draws the widget's own views on a stand-in Lock Screen in Apple's iPhone simulator, so that they can be looked at.
import SwiftUI
import WidgetKit

let T0: MS = 1_800_000_000_000, HR: MS = 3_600_000
func made(_ temp: Double, _ code: Int, _ lo: Double, _ hi: Double, _ pop: Int, day: Bool = true, hourTemp: Double? = nil, age: Double = 0, warn: String? = nil) -> WX {
    let t = T0 - age * HR
    let hours = (0..<31).map { Hour(at: t + Double($0) * HR, temp: (hourTemp ?? temp) + 8 * sin(Double($0) / 24 * 6.28), code: code, day: day, pop: pop) }
    let days = (0..<10).map { d -> Day in let at = t + (Double(d) * 24 - 12) * HR; return Day(at: at, hi: hi - Double(d), lo: lo - Double(d), code: code, pop: pop, rise: at + 7 * HR, set: at + 17 * HR) }
    return WX(at: t, zone: "America/Chicago", temp: temp, feel: temp, code: code, hours: hours, days: days, warns: warn.map { [Warn(name: $0, from: 0, to: T0 * 2)] })
}
func views(_ w: WX?, c: Bool = false, err: Bool = false) -> LockViews { LockViews(f: Lock(w, now: T0, celsius: c), loadError: err) }

struct Wall: View {
    var body: some View {
        ZStack {
            LinearGradient(colors: [Color(red: 0.16, green: 0.22, blue: 0.36), Color(red: 0.33, green: 0.42, blue: 0.56), Color(red: 0.20, green: 0.25, blue: 0.33)], startPoint: .top, endPoint: .bottom)
            Ellipse().fill(Color.white.opacity(0.10)).frame(width: 520, height: 180).offset(x: -80, y: 120).blur(radius: 40)
            Ellipse().fill(Color.black.opacity(0.22)).frame(width: 480, height: 200).offset(x: 120, y: 260).blur(radius: 50)
        }.ignoresSafeArea()
    }
}

struct LockPage: View {
    let v: LockViews
    var body: some View {
        ZStack(alignment: .top) {
            Wall()
            VStack(spacing: 0) {
                v.inline.font(.system(size: 17, weight: .semibold)).frame(width: 234, height: 26).padding(.top, 78)
                Text("9:41").font(.system(size: 96, weight: .semibold, design: .rounded)).frame(height: 100)
                HStack(spacing: 16) {
                    v.rectangular.frame(width: 160, height: 72)
                    v.circular.frame(width: 72, height: 72)
                }.padding(.top, 10)
            }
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
            Color(red: 0.13, green: 0.17, blue: 0.24).ignoresSafeArea()
            VStack(alignment: .leading, spacing: 5) { ForEach(list.indices, id: \.self) { list[$0] } }.padding(.top, 60)
        }.foregroundStyle(.white)
    }
}

struct Inlines: View {
    let all: [(String, LockViews)]
    var body: some View {
        ZStack(alignment: .top) {
            Color(red: 0.13, green: 0.17, blue: 0.24).ignoresSafeArea()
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

struct Homes: View {
    let w: WX, look: Int
    func one(_ f: WidgetFamily, _ W: Double, _ H: Double) -> some View {
        let R = read(w, now: T0), L = lookOf(look, R, dark: false)
        return WidgetBody(c: Ctx(W: W, H: H, fam: f, L: L, R: R, look: look, place: "Springfield", loadError: false, now: T0, isC: false, is12: true, zone: TimeZone(identifier: "America/Chicago")!))
            .frame(width: W, height: H).foregroundColor(Color(hex: L.tx))
            .background(LinearGradient(colors: L.bg.map { Color(hex: $0) }, startPoint: .top, endPoint: .bottom)).clipShape(RoundedRectangle(cornerRadius: 22))
    }
    var body: some View { VStack(spacing: 12) { one(.systemSmall, 158, 158); one(.systemMedium, 338, 158); one(.systemLarge, 338, 354) }.padding(.top, 50) }
}

struct Live: View {
    @State var w: WX?
    @State var msg = "loading"
    var body: some View {
        ZStack(alignment: .top) {
            Color(red: 0.13, green: 0.17, blue: 0.24).ignoresSafeArea()
            VStack(spacing: 12) {
                Text(msg).font(.system(size: 13))
                if let w {
                    let v = LockViews(f: Lock(w, now: Date().ms, celsius: false), loadError: false)
                    v.rectangular.frame(width: 160, height: 72)
                    v.circular.frame(width: 72, height: 72)
                    v.inline.frame(width: 234, height: 26)
                    Text(Lock(w, now: Date().ms, celsius: false)?.spoken ?? "nil").font(.system(size: 13))
                    Text(w.hours.prefix(24).map { "\($0.pop)" }.joined(separator: " ")).font(.system(size: 11))
                    Text(w.days.map { "\(jsRound($0.lo))-\(jsRound($0.hi)) \($0.pop)%" }.joined(separator: ", ")).font(.system(size: 11))
                }
            }.padding(60)
        }.foregroundStyle(.white)
        .task {
            do { w = try await Forecast.load(lat: 41.88, lon: -87.63, now: Date().ms); msg = "Chicago, live. Warnings read: \(w?.warns != nil)" } catch { msg = "failed: \(error)" }
        }
    }
}

@main struct Shots: App {
    var page: String { ProcessInfo.processInfo.arguments.last ?? "" }
    var body: some Scene {
        WindowGroup {
            Group {
                switch page {
                case "lock-rain": LockPage(v: views(made(79, 65, 76, 84, 90)))
                case "lock-cloudy": LockPage(v: views(made(72, 3, 64, 88, 3)))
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
                case "inline": Inlines(all: [("usual", views(made(79, 65, 76, 84, 90))), ("longest", views(made(-12, 75, -22, -10, 100))), ("none", views(nil))])
                case "home1": Homes(w: made(72, 61, 64, 88, 40), look: FLYWAY)
                case "home2": Homes(w: made(72, 61, 64, 88, 40), look: 0)
                case "live": Live()
                default: Text(page)
                }
            }
            .environment(\.colorScheme, .dark)
            .statusBarHidden().persistentSystemOverlays(.hidden)
        }
    }
}
