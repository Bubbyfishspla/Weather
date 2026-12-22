import SwiftUI
import WidgetKit
import AppIntents

// Weather DX widget: the app's Today page (now, the sun's path, the next hours and days) in the app's looks. Flyway, with its hills, is the default.

/// Units and clocks, as the phone is set.
enum Units {
    static var celsius: Bool {
        let f = MeasurementFormatter()
        f.locale = .current
        return !f.string(from: Measurement(value: 20, unit: UnitTemperature.celsius)).contains("F")
    }
    static var is12: Bool { (DateFormatter.dateFormat(fromTemplate: "j", options: 0, locale: .current) ?? "h a").contains("a") }
}

struct Ctx {
    let W: Double, H: Double
    let fam: WidgetFamily
    let L: Look
    let R: Reading?
    let look: Int
    let place: String
    let loadError: Bool
    let now: MS
    let isC: Bool, is12: Bool
    let zone: TimeZone

    var room: Double { W - 40 }

    func deg(_ v: Double?) -> String {
        guard let v else { return "–" }
        return "\(jsRound(isC ? (v - 32) * 5 / 9 : v))°"
    }
    func degU(_ v: Double?) -> String { deg(v) + (isC ? "C" : "F") }

    func fmt(_ ms: MS, _ pattern: String) -> String {
        let f = DateFormatter()
        f.locale = is12 ? .current : Locale(identifier: "en_GB")
        f.timeZone = zone
        f.dateFormat = pattern
        return f.string(from: Date(ms: ms))
    }
    func clock(_ ms: MS) -> String { is12 ? fmt(ms, "h:mm a") : fmt(ms, "HH:mm") }
    func hr(_ ms: MS) -> String { (is12 ? fmt(ms, "ha") : fmt(ms, "HH")).replacingOccurrences(of: " ", with: "") }
    func left(_ ms: MS) -> String {
        let hh = Int(ms / 3_600_000), mm = Int(ms.truncatingRemainder(dividingBy: 3_600_000) / 60_000)
        return (hh > 0 ? "\(hh)h " : "") + "\(mm)m"
    }

    // Text in the look's colours.
    func t(_ s: String, _ size: Double, _ weight: Font.Weight = .regular, color: String? = nil, minScale: Double = 1, mono: Bool = false) -> Text {
        var x = Text(s).font(.system(size: size, weight: weight)).foregroundColor(Color(hex: color ?? L.tx))
        if mono { x = x.monospacedDigit() }
        return x
    }
    func line(_ s: String, _ size: Double, _ weight: Font.Weight = .regular, color: String? = nil, minScale: Double = 1, mono: Bool = false) -> some View {
        t(s, size, weight, color: color, mono: mono).lineLimit(1).minimumScaleFactor(minScale)
    }
    func soft(_ s: String, _ size: Double, minScale: Double = 1, mono: Bool = false) -> some View { line(s, size, color: L.soft, minScale: minScale, mono: mono) }
    func mut(_ s: String, _ size: Double) -> some View { line(s, size, color: L.mut) }
    func chip(_ s: String, _ size: Double, radius: Double) -> some View {
        soft(s, size, mono: true).padding(.horizontal, 4).padding(.vertical, 1).background(Color(hex: L.card), in: RoundedRectangle(cornerRadius: radius))
    }
    func icon(_ name: String, _ size: Double, color: String? = nil, label: String) -> some View {
        Image(systemName: name).font(.system(size: size)).foregroundColor(Color(hex: color ?? L.tx)).accessibilityLabel(label)
    }
    func bigTemp(_ size: Double) -> some View {
        t(R.map { degU($0.cur.temp) } ?? "–°", size, .thin).lineLimit(1).minimumScaleFactor(0.7).contentTransition(.numericText()).widgetAccentable()
    }

    var switchLabel: String { "Change look, now " + NAMES[look] }
    var buttons: some View {
        HStack(spacing: 8) {
            Button(intent: NextLookIntent()) { icon("paintpalette", 17, color: L.soft, label: switchLabel).frame(width: 32, height: 32) }.buttonStyle(.plain)
            Button(intent: RefreshIntent()) { icon("arrow.clockwise", 17, color: L.soft, label: "Refresh").frame(width: 32, height: 32) }.buttonStyle(.plain)
        }
    }

    // Now: the place, the temperature in large thin figures, the sky, today's high and low.
    func hero(_ width: Double) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            line(place.isEmpty ? "Here" : place, 15, .semibold, minScale: 0.8)
            t(R.map { degU($0.cur.temp) } ?? "–°", 48, .thin).lineLimit(1).minimumScaleFactor(0.7).contentTransition(.numericText()).widgetAccentable()
            Spacer(minLength: 0)
            if let R {
                VStack(alignment: .leading, spacing: 6) {
                    HStack(spacing: 6) {
                        icon(skyIcon(R.cur.code, R.cur.day), 17, label: "Sky")
                        line(word(R.cur.code), 15, minScale: 0.75)
                    }
                    if R.stale {
                        staleText(15).padding(.horizontal, 6).padding(.vertical, 2).background(Color(hex: L.card), in: RoundedRectangle(cornerRadius: 6))
                    } else {
                        soft("H " + deg(R.today.hi) + "  L " + deg(R.today.lo), 15, mono: true)
                    }
                }
            } else {
                soft(loadError ? "No forecast yet" : "Finding you", 15)
            }
        }
        .frame(width: width, alignment: .leading)
        .frame(maxHeight: .infinity, alignment: .leading)
    }
    func staleText(_ size: Double) -> some View {
        Text(Date(ms: R?.w.at ?? now), style: .relative).font(.system(size: size)).foregroundColor(Color(hex: L.soft)).lineLimit(1).fixedSize()
    }

    // The sun's path with its two times, and the look and refresh buttons above it.
    func sky(_ w: Double, _ ah: Double, _ withNote: Bool) -> some View {
        VStack(alignment: .trailing, spacing: 4) {
            buttons
            if let R {
                sunArc(w, ah, R, L)
                HStack {
                    chip(clock(R.from), 13, radius: 5)
                    Spacer(minLength: 0)
                    chip(clock(R.to), 13, radius: 5)
                }
                .frame(width: w)
                if withNote {
                    soft(R.up ? left(R.to - now) + " of daylight left" : "Sunrise at " + clock(R.to), 13, minScale: 0.85)
                        .frame(maxWidth: .infinity, alignment: .leading)
                }
            } else {
                Spacer(minLength: 0)
            }
        }
        .frame(width: w, alignment: .trailing)
        .frame(maxHeight: .infinity, alignment: .trailing)
    }
    func top(_ w: Double, _ h: Double, _ withNote: Bool) -> some View {
        HStack(alignment: .top, spacing: 12) {
            hero(130)
            sky(w - 142, withNote ? 54 : 56, withNote)
        }
        .frame(width: w, height: h)
    }

    // Next 24 hours: every 4th hour, with the temperature as a line and the chance of rain.
    func next(_ w: Double, _ h: Double) -> AnyView {
        guard let R else { return AnyView(EmptyView()) }
        let iw = w - 24
        var got: [Hour] = [0, 4, 8, 12, 16, 20, 24].compactMap { j in R.s + j < R.w.hours.count ? R.w.hours[R.s + j] : nil }
        got[0].temp = R.cur.temp
        got[0].code = R.cur.code
        let pts = got
        let n = pts.count, cw = iw / Double(n), ch = h - 24 - 90
        let lo = pts.map(\.temp).min() ?? 0, hi = pts.map(\.temp).max() ?? 0
        let ys: [Double] = pts.map { p in 20 + (1 - (p.temp - lo) / (hi - lo == 0 ? 1 : hi - lo)) * (ch - 28) }
        let poly: [Cmd] = pts.indices.map { j in
            let x = (Double(j) + 0.5) / Double(n) * iw
            return j == 0 ? Cmd.M(x, ys[j]) : Cmd.L(x, ys[j])
        }
        return AnyView(VStack(alignment: .leading, spacing: 8) {
            line("Next 24 hours", 15, .semibold).frame(height: 18)
            VStack(alignment: .leading, spacing: 4) {
                HStack(spacing: 0) {
                    ForEach(pts.indices, id: \.self) { j in mut(j > 0 ? hr(pts[j].at) : "Now", 13).frame(width: cw, height: 16) }
                }
                HStack(spacing: 0) {
                    ForEach(pts.indices, id: \.self) { j in icon(skyIcon(pts[j].code, pts[j].day), 17, label: word(pts[j].code)).frame(width: cw, height: 20) }
                }
                ZStack(alignment: .topLeading) {
                    strokeView(poly, L.acc, 2, iw, ch)
                    HStack(spacing: 0) {
                        ForEach(pts.indices, id: \.self) { j in
                            VStack(spacing: 0) {
                                line(deg(pts[j].temp), 13, .semibold, mono: true).frame(height: 16)
                                Circle().fill(Color(hex: L.acc)).frame(width: 6, height: 6)
                            }
                            .padding(.top, max(0, ys[j] - 19))
                            .frame(width: cw, height: ch, alignment: .top)
                        }
                    }
                    .frame(width: iw, height: ch)
                }
                .frame(width: iw, height: ch)
                HStack(spacing: 0) {
                    ForEach(pts.indices, id: \.self) { j in
                        line("\(pts[j].pop)%", 13, .semibold, color: L.rain, mono: true).opacity(pts[j].pop < 20 ? 0 : 1).frame(width: cw, height: 16)
                    }
                }
            }
        }
        .padding(12)
        .frame(width: w, height: h, alignment: .topLeading)
        .background(Color(hex: L.card), in: ContainerRelativeShape()))
    }

    // Next 10 days: the sky, the chance of rain, and each day's low to high on one shared scale.
    func tenDays(_ lw: Double, _ lh: Double, _ n: Int, _ pad: Double = 12) -> AnyView {
        guard let R else { return AnyView(EmptyView()) }
        let all = R.w.days.filter { $0.at >= R.today.at }
        let lo0 = all.map(\.lo).min() ?? 0, hi0 = all.map(\.hi).max() ?? 0
        let span = hi0 - lo0 == 0 ? 1 : hi0 - lo0
        let bw = lw - 24 - 222, rowH = floor((lh - 44 - pad) / Double(n))
        let rows = Array(all.prefix(n).enumerated())
        func name(_ d: Day, _ j: Int) -> String { j > 0 ? fmt(d.at + 43_200_000, "EEE") + " " + fmt(d.at + 43_200_000, "d") : "Today" }
        return AnyView(VStack(alignment: .leading, spacing: 0) {
            line("Next 10 days", 15, .semibold, minScale: 0.8).frame(maxWidth: .infinity, alignment: .leading).frame(height: 32)
            ForEach(rows, id: \.offset) { j, d in
                HStack(spacing: 6) {
                    line(name(d, j), 15, .semibold).frame(width: 60, alignment: .leading)
                    icon(skyIcon(d.code), 17, label: word(d.code)).frame(width: 24)
                    line("\(d.pop)%", 15, color: L.rain, mono: true).opacity(d.pop < 20 ? 0 : 1).frame(width: 36, alignment: .leading)
                    line(deg(d.lo), 15, color: L.mut, mono: true).frame(width: 36, alignment: .trailing)
                    ZStack(alignment: .leading) {
                        Capsule().fill(Color(hex: alpha(L.tx, "26"))).frame(width: max(0, bw), height: 6)
                        Capsule().fill(LinearGradient(colors: [Color(hex: L.lo), Color(hex: L.acc)], startPoint: .leading, endPoint: .trailing))
                            .frame(width: max(6, bw * (d.hi - d.lo) / span), height: 6)
                            .offset(x: bw * (d.lo - lo0) / span)
                    }
                    .frame(width: max(0, bw), height: 6, alignment: .leading)
                    line(deg(d.hi), 15, .semibold, mono: true).frame(width: 36, alignment: .trailing)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                .frame(height: rowH)
            }
        }
        .padding(.top, pad).padding(.bottom, 12).padding(.horizontal, 12)
        .frame(width: lw, height: lh, alignment: .topLeading)
        .background(Color(hex: L.card), in: ContainerRelativeShape()))
    }

    // Cloud frog: where the frog sits. The scene behind is placed from edge to edge so that the frog's face fills this box;
    // below its smile a veil pales the forest under the words.
    struct Pond { let fx, fy, s, t, v, f, b: Double }
    func pond(_ w: Double, _ h: Double, _ y: Double, _ b: Double = 26) -> Pond {
        let s = min(w * 0.94 / 902, h * 1.3 / 420)
        return Pond(fx: 20 + w / 2, fy: y + h / 2, s: s, t: y, v: (y + h / 2 + 90 * s).rounded(), f: y + h + 4, b: b)
    }
}

struct Page<Content: View>: View {
    let content: Content
    init(@ViewBuilder _ c: () -> Content) { content = c() }
    var body: some View {
        VStack(alignment: .leading, spacing: 12) { content }
            .padding(20)
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
    }
}

// The whole widget for one look and size.
struct WidgetBody: View {
    let c: Ctx

    var body: some View {
        if c.L.sc != nil { frog } else { plain }
    }

    // The drawing behind: the Flyway hills across the lower half, or the paper look's lines.
    @ViewBuilder var back: some View {
        if let land = c.L.land {
            hills(c.W, (c.H / 2).rounded(), land)
        } else if let s = scene(c.look, c.R, c.W, c.H, c.L, Int(c.now / 3_600_000)) {
            s
        }
    }

    @ViewBuilder var plain: some View {
        let room = c.room, H = c.H
        ZStack(alignment: .bottom) {
            back
            switch c.fam {
            case .systemSmall: Page { c.hero(room) }
            case .systemMedium: Page { c.top(room, 122, false) }
            default:
                if c.R == nil {
                    Page { c.top(room, 140, true); Spacer(minLength: 0) }
                } else if c.fam == .systemLarge {
                    Page { c.top(room, 140, true); c.next(room, H - 40 - 152) }
                } else {
                    Page { c.top(room, 122, false); c.next(room, 160); c.tenDays(room, H - 40 - 134 - 172, 5, 0) }
                }
            }
        }
        .frame(width: c.W, height: c.H)
    }

    // Cloud frog: the reading on top, the frog cloud in the middle over its gorge, the sky and the sun below, then the forecast cards.
    var frog: some View {
        let room = c.room, H = c.H, R = c.R
        let hl = hlView(R)
        let place = c.line(c.place.isEmpty ? "Here" : c.place, 13, .semibold, minScale: 0.8)
        let head = HStack(alignment: .top, spacing: 10) {
            c.bigTemp(28)
            VStack(alignment: .leading, spacing: 0) { place; hl }.frame(maxWidth: .infinity, alignment: .leading)
            c.buttons.padding(.top, 4)
        }
        .frame(width: room, height: 38)
        let foot = HStack(spacing: 6) {
            if let R {
                c.icon(skyIcon(R.cur.code, R.cur.day), 17, label: "Sky")
                c.line(word(R.cur.code), 15, minScale: 0.8)
                Spacer(minLength: 0)
                c.soft((R.up ? "Sunset " : "Sunrise ") + c.clock(R.to), 15, mono: true)
            } else {
                Spacer(minLength: 0)
            }
        }
        .frame(width: room, height: 18)

        let small = c.fam == .systemSmall
        let cards: [AnyView]
        let used: Double
        if small || R == nil || c.fam == .systemMedium {
            cards = []; used = 0
        } else if c.fam == .systemLarge {
            cards = [c.next(room, 166)]; used = 166
        } else {
            cards = [c.next(room, 160), c.tenDays(room, 196, 5, 0)]; used = 356
        }
        let pond: Ctx.Pond = small
            ? c.pond(room, H - 40 - 34 - 32 - 24, 20 + 34 + 12, H)
            : c.pond(room, H - 40 - 38 - 18 - used - 12 * Double(cards.count + 2), 20 + 38 + 12, cards.isEmpty ? H : 26)
        let ph = small ? H - 40 - 34 - 32 - 24 : H - 40 - 38 - 18 - used - 12 * Double(cards.count + 2)

        return ZStack(alignment: .topLeading) {
            frogBack(pond)
            if small {
                Page {
                    HStack(spacing: 8) {
                        c.bigTemp(28)
                        Spacer(minLength: 0)
                        if let R { c.icon(skyIcon(R.cur.code, R.cur.day), 20, label: "Sky") }
                    }
                    .frame(maxWidth: .infinity, alignment: .leading).frame(height: 34)
                    Color.clear.frame(width: room, height: max(0, ph))
                    VStack(alignment: .leading, spacing: 0) { place; hl }.frame(maxWidth: .infinity, alignment: .leading).frame(height: 32)
                }
            } else {
                Page {
                    head
                    Color.clear.frame(width: room, height: max(0, ph))
                    foot
                    ForEach(cards.indices, id: \.self) { cards[$0] }
                }
            }
        }
        .frame(width: c.W, height: c.H)
    }

    func hlView(_ R: Reading?) -> AnyView {
        if let R {
            if R.stale { return AnyView(c.staleText(13)) }
            return AnyView(c.soft("H " + c.deg(R.today.hi) + "  L " + c.deg(R.today.lo), 13, mono: true))
        }
        return AnyView(c.soft(c.loadError ? "No forecast yet" : "Finding you", 13))
    }

    func frogBack(_ p: Ctx.Pond) -> some View {
        let W = c.W, H = c.H, bg0 = c.L.bg[0], veil = c.L.veil ?? "#ffffff"
        let vh = max(0, p.f - p.v), fh = max(0, min(H, p.f + p.b) - p.f)
        return ZStack(alignment: .topLeading) {
            land(W, H, c.L.sc ?? [:], p.fx, p.fy, p.s)
            Rectangle().fill(Color(hex: bg0)).frame(width: W, height: max(0, p.t - 10))
            Rectangle().fill(LinearGradient(colors: [Color(hex: bg0), Color(hex: alpha(bg0, "00"))], startPoint: .top, endPoint: .bottom))
                .frame(width: W, height: 24).offset(y: p.t - 10)
            Rectangle().fill(LinearGradient(colors: [Color(hex: alpha(veil, "00")), Color(hex: alpha(veil, "D9")), Color(hex: alpha(veil, "E6"))], startPoint: .top, endPoint: .bottom))
                .frame(width: W, height: vh).offset(y: p.v)
            Rectangle().fill(Color(hex: alpha(veil, "E6"))).frame(width: W, height: fh).offset(y: p.f)
            Rectangle().fill(LinearGradient(colors: [Color(hex: alpha(veil, "E6")), Color(hex: alpha(veil, "00"))], startPoint: .top, endPoint: .bottom))
                .frame(width: W, height: 16).offset(y: p.f + p.b)
        }
        .frame(width: W, height: H, alignment: .topLeading)
        .clipped()
    }
}

// The Lock Screen: the weather now, today's high and low, and the chance of rain. The phone picks the colours.
struct LockViews {
    let f: Lock?
    let loadError: Bool

    var icon: String { f.map { skyIcon($0.code, $0.day) + ".fill" } ?? "cloud.sun.fill" }

    // Where the temperature sits between today's low and high.
    @ViewBuilder var circular: some View {
        if let f {
            Gauge(value: f.spot) {
                EmptyView()
            } currentValueLabel: {
                Text("\(f.temp)").lineLimit(1).minimumScaleFactor(0.5)
            } minimumValueLabel: {
                Text("\(f.lo)").lineLimit(1).minimumScaleFactor(0.5)
            } maximumValueLabel: {
                Text("\(f.hi)").lineLimit(1).minimumScaleFactor(0.5)
            }
            .gaugeStyle(.accessoryCircular)
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(f.spoken)
        } else {
            VStack(spacing: 0) {
                Image(systemName: icon).font(.system(size: 15))
                Text("–").font(.system(size: 20, weight: .semibold))
            }
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(waiting)
        }
    }

    @ViewBuilder var rectangular: some View {
        if let f {
            VStack(alignment: .leading, spacing: 0) {
                HStack(spacing: 5) {
                    Image(systemName: icon).font(.system(size: 17))
                    Text("\(f.temp)°").font(.system(size: 20, weight: .medium)).lineLimit(1).layoutPriority(1)
                    if let old = f.old {
                        Text("\(Text(Date(ms: old), style: .relative)) ago").font(.system(size: 12)).foregroundStyle(.secondary).lineLimit(1).minimumScaleFactor(0.7)
                    }
                }
                Text(f.sky).font(.system(size: 16)).lineLimit(1).minimumScaleFactor(0.65)
                HStack(spacing: 8) {
                    Text(f.range)
                    if let chance = f.chance { Text(chance) }
                }
                .font(.system(size: 16)).foregroundStyle(.secondary).lineLimit(1).minimumScaleFactor(0.65)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(f.spoken)
        } else {
            VStack(alignment: .leading, spacing: 0) {
                Text("Weather DX").font(.system(size: 16, weight: .semibold))
                Text(waiting).font(.system(size: 16)).foregroundStyle(.secondary)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
    }

    // One line above the clock. The phone shows as much of it as fits.
    @ViewBuilder var inline: some View {
        if let f {
            let now = "\(f.temp)°", chance = f.chance.map { " " + $0 } ?? ""
            ViewThatFits {
                Label(now + " " + f.range + chance, systemImage: icon)
                Label(now + chance, systemImage: icon)
                Label(now, systemImage: icon)
            }
            .accessibilityLabel(f.spoken)
        } else {
            Text("Weather DX")
        }
    }

    var waiting: String { loadError ? "No forecast yet" : "Finding you" }
}

struct EntryView: View {
    let entry: Entry
    @Environment(\.widgetFamily) var fam
    @Environment(\.colorScheme) var scheme

    var lock: LockViews { LockViews(f: Lock(entry.wx, now: entry.date.ms, celsius: Units.celsius), loadError: entry.loadError) }

    var body: some View {
        switch fam {
        case .accessoryCircular: lock.circular.containerBackground(for: .widget) { Color.clear }
        case .accessoryRectangular: lock.rectangular.containerBackground(for: .widget) { Color.clear }
        case .accessoryInline: lock.inline.containerBackground(for: .widget) { Color.clear }
        default:
            let R = read(entry.wx, now: entry.date.ms)
            let L = lookOf(entry.look, R, dark: scheme == .dark)
            GeometryReader { g in
                WidgetBody(c: Ctx(W: g.size.width, H: g.size.height, fam: fam, L: L, R: R, look: entry.look, place: entry.place, loadError: entry.loadError,
                                  now: entry.date.ms, isC: Units.celsius, is12: Units.is12, zone: TimeZone(identifier: R?.w.zone ?? "") ?? .current))
            }
            .foregroundColor(Color(hex: L.tx))
            .tint(Color(hex: L.acc))
            .containerBackground(for: .widget) {
                if L.bg.count > 1 {
                    LinearGradient(colors: L.bg.map { Color(hex: $0) }, startPoint: .top, endPoint: .bottom)
                } else {
                    Color(hex: L.bg[0])
                }
            }
        }
    }
}
