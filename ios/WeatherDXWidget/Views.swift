import SwiftUI
import WidgetKit
import AppIntents

// Weather DX widget: the app's Today page (now, the sun's path, the next hours and days) over the app's own backgrounds (see Looks.swift and ios/pictures). Flyway is the default.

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
    let choice: Choice
    let place: String
    let notice: Notice
    let now: MS
    let isC: Bool, is12: Bool
    let zone: TimeZone

    var room: Double { W - 40 }
    /// The town. Without a name for it "Here", and with no weather either just whose widget this is.
    var here: String { !place.isEmpty ? place : R == nil ? "Weather DX" : "Here" }
    /// Words that stand on a picture shrink with it on a small phone, so they stay on the part of it that is kept quiet for them.
    /// The original Flyway never did that, so there it is only for the phones that are too small for it.
    var k: Double {
        let k = min(1, fam == .systemSmall ? H / 165 : fam == .systemExtraLarge ? 1 : W / 350)
        return L.old != nil && k > 0.93 ? 1 : k
    }
    /// The forecast cards' corners.
    var corners: AnyShape { L.old != nil ? AnyShape(ContainerRelativeShape()) : AnyShape(RoundedRectangle(cornerRadius: 12, style: .continuous)) }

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
    func soft(_ s: String, _ size: Double, minScale: Double = 1, mono: Bool = false) -> some View { line(s, size, color: L.tx, minScale: minScale, mono: mono) }
    func chip(_ s: String, _ size: Double, radius: Double, minScale: Double = 1) -> some View {
        soft(s, size, minScale: minScale, mono: true).padding(.horizontal, 4).padding(.vertical, 1).background(Color(hex: L.card), in: RoundedRectangle(cornerRadius: radius))
    }
    func icon(_ name: String, _ size: Double, color: String? = nil, label: String) -> some View {
        Image(systemName: name).font(.system(size: size)).foregroundColor(Color(hex: color ?? L.tx)).accessibilityLabel(label)
    }
    func bigTemp(_ size: Double) -> some View {
        t(R.map { degU($0.cur.temp) } ?? notice.title, size, .thin).lineLimit(1).minimumScaleFactor(0.7).contentTransition(.numericText()).widgetAccentable()
    }

    // The look button is only there while it decides the look: not on a widget that was set to one theme.
    var switchLabel: String { "Change look, now " + NAMES[choice.look] }
    var buttons: some View {
        HStack(spacing: 8) {
            if choice.button {
                Button(intent: NextLookIntent()) { round("paintpalette", switchLabel) }.buttonStyle(.plain)
            }
            Button(intent: RefreshIntent()) { round("arrow.clockwise", "Refresh") }.buttonStyle(.plain)
        }
    }
    @ViewBuilder func round(_ name: String, _ label: String) -> some View {
        if L.old != nil {
            icon(name, 17, label: label).frame(width: 32, height: 32).contentShape(Rectangle())
        } else {
            icon(name, 15, label: label).frame(width: 32, height: 32).background(Color(hex: L.card), in: Circle())
        }
    }

    // On a drawn scene: all the words together at the top left, as on the app's Today page, so the rest of the widget is picture.
    var words: some View {
        VStack(alignment: .leading, spacing: 0) {
            line(here, 15 * k, .semibold, minScale: 0.8)
            if let R {
                t(degU(R.cur.temp), 44 * k, .thin).lineLimit(1).minimumScaleFactor(0.7).contentTransition(.numericText()).widgetAccentable().padding(.vertical, -2 * k)
                HStack(spacing: 5) {
                    icon(skyIcon(R.cur.code, R.cur.day), 15 * k, label: "Sky")
                    line(word(R.cur.code), 15 * k, minScale: 0.75)
                }
                .frame(maxWidth: fam == .systemSmall ? nil : 118 * k, alignment: .leading) // the longest words end before the tractor on Plains
                hiLo(R, 15 * k).padding(.top, 2 * k)
                // a saved forecast says so, on the larger ones in the sunset's place; on a small one it stays clear of the notes at the foot of the drawn maps
                if fam != .systemSmall { Spacer(minLength: 3) }
                if R.stale { savedChip(R, 13 * k).padding(.leading, -4) } else if fam != .systemSmall { chip(sunWord(R), 13 * k, radius: 6).padding(.leading, -4) }
            } else {
                nothing(26 * k, 15 * k).padding(.top, 4 * k).frame(maxWidth: fam == .systemSmall ? nil : 126 * k, alignment: .leading)
            }
        }
        .shadow(color: Color(hex: L.bg).opacity(0.7), radius: 3)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }
    func hiLo(_ R: Reading, _ size: Double) -> some View { soft("H " + deg(R.today.hi) + "  L " + deg(R.today.lo), size, mono: true) }
    func saved(_ R: Reading, short: Bool = false) -> String { savedAt(R.w.at, now: now, zone: zone, is12: is12, short: short) }
    /// When the forecast was saved, without the time where the day and the time don't fit.
    func savedChip(_ R: Reading, _ size: Double) -> some View {
        ViewThatFits(in: .horizontal) {
            chip(saved(R), size, radius: 6)
            chip(saved(R, short: true), size, radius: 6, minScale: 0.7)
        }
    }
    /// Whether that fits beside the buttons, above the sun's path. On a small one, and beside two buttons on the smallest phones, it takes the place of the high and low.
    var savedAbove: Bool { fam != .systemSmall && (W > 330 || !choice.button) }
    /// In the weather's place when there is none to show, so that a widget is never just a dash.
    func nothing(_ big: Double, _ size: Double) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            line(notice.title, big, .light, minScale: 0.6)
            t(notice.more, size).lineLimit(2).minimumScaleFactor(0.8).fixedSize(horizontal: false, vertical: true)
        }
    }
    func sunWord(_ R: Reading) -> String { (R.up ? "Sunset " : "Sunrise ") + clock(R.to) }

    // Now: the place, the temperature in large thin figures, the sky, today's high and low.
    func hero(_ width: Double) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            line(here, 15 * k, .semibold, minScale: 0.8)
            if let R {
                t(degU(R.cur.temp), 48 * k, .thin).lineLimit(1).minimumScaleFactor(0.7).contentTransition(.numericText()).widgetAccentable()
                Spacer(minLength: 0)
                VStack(alignment: .leading, spacing: 6) {
                    HStack(spacing: 6) {
                        icon(skyIcon(R.cur.code, R.cur.day), 17, label: "Sky")
                        line(word(R.cur.code), 15, minScale: 0.75)
                    }
                    // the larger ones have room for both, see sky
                    if R.stale, !savedAbove { savedChip(R, 13).padding(.leading, -4) } else { hiLo(R, 15) }
                }
            } else {
                nothing(26 * k, 15).padding(.top, 6 * k)
                Spacer(minLength: 0)
            }
        }
        .frame(width: width, alignment: .leading)
        .frame(maxHeight: .infinity, alignment: .leading)
    }

    // The sun's path with its two times, and the look and refresh buttons above it.
    func sky(_ w: Double, _ ah: Double, _ withNote: Bool) -> some View {
        VStack(alignment: .trailing, spacing: 4) {
            HStack(spacing: 8) {
                if let R, R.stale, savedAbove { savedChip(R, 13) }
                buttons
            }
            if let R {
                sunArc(w, ah, R, L)
                HStack {
                    chip(clock(R.from), 13, radius: 5)
                    Spacer(minLength: 0)
                    chip(clock(R.to), 13, radius: 5)
                }
                .frame(width: w)
                if withNote {
                    let note = R.up ? left(R.to - now) + " of daylight left" : "Sunrise at " + clock(R.to)
                    if L.old != nil {
                        soft(note, 13, minScale: 0.85).frame(maxWidth: .infinity, alignment: .leading)
                    } else {
                        chip(note, 13, radius: 5, minScale: 0.7).frame(maxWidth: .infinity, alignment: .trailing)
                    }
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
            hero(130 * k)
            sky(w - 130 * k - 12, withNote ? 54 : 56, withNote)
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
        let titled = h >= 150 // the smallest phones have no room for the heading, and the hours speak for themselves
        let n = pts.count, cw = iw / Double(n), ch = h - 24 - (titled ? 90 : 64)
        let lo = pts.map(\.temp).min() ?? 0, hi = pts.map(\.temp).max() ?? 0
        let ys: [Double] = pts.map { p in 20 + (1 - (p.temp - lo) / (hi - lo == 0 ? 1 : hi - lo)) * (ch - 28) }
        let poly: [Cmd] = pts.indices.map { j in
            let x = (Double(j) + 0.5) / Double(n) * iw
            return j == 0 ? Cmd.M(x, ys[j]) : Cmd.L(x, ys[j])
        }
        return AnyView(VStack(alignment: .leading, spacing: 8) {
            if titled { line("Next 24 hours", 15, .semibold).frame(height: 18) }
            VStack(alignment: .leading, spacing: 4) {
                HStack(spacing: 0) {
                    ForEach(pts.indices, id: \.self) { j in line(j > 0 ? hr(pts[j].at) : "Now", 13, color: L.mut, minScale: 0.7).frame(width: cw - 2, height: 16).frame(width: cw) }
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
        .background(Color(hex: L.card), in: corners))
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
            line("Next \(rows.count) days", 15, .semibold, minScale: 0.8).frame(maxWidth: .infinity, alignment: .leading).frame(height: 32)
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
        .background(Color(hex: L.card), in: corners))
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

// The whole widget for one look and size. The picture lies behind it, in the widget's own background.
struct WidgetBody: View {
    let c: Ctx

    var body: some View {
        switch c.fam {
        case .systemSmall: small
        case .systemMedium:
            let edge = c.L.layout == .scene ? 16 * c.k : 20
            if c.L.old != nil, c.k == 1 {
                top(c.room, 122).frame(width: c.W, height: c.H) // its old place, to the point
            } else {
                top(c.room, c.H - 2 * edge).padding(.horizontal, 20).padding(.vertical, edge)
            }
        case .systemLarge:
            let above = (140 * c.k).rounded()
            Page {
                top(c.room, above)
                if c.R != nil { c.next(c.room, c.H - 40 - 12 - above) } else { Spacer(minLength: 0) }
            }
        default: extra
        }
    }

    // Everything above the cards.
    @ViewBuilder func top(_ w: Double, _ h: Double) -> some View {
        switch c.L.layout {
        case .scene: HStack(alignment: .top, spacing: 8) { c.words; c.buttons }.frame(width: w, height: h)
        case .arc: c.top(w, h, c.fam != .systemMedium)
        case .frog: frog(w, h)
        }
    }

    @ViewBuilder var small: some View {
        switch c.L.layout {
        case .scene: c.words.padding(.horizontal, 16 * c.k).padding(.vertical, 14 * c.k)
        case .arc: Page { c.hero(c.room) }
        case .frog:
            VStack(alignment: .leading, spacing: 0) {
                HStack(spacing: 8) {
                    c.bigTemp(28 * c.k)
                    Spacer(minLength: 0)
                    if let R = c.R { c.icon(skyIcon(R.cur.code, R.cur.day), 20 * c.k, label: "Sky") }
                }
                Spacer(minLength: 0)
                place
                hlView(c.R)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
            .padding(.horizontal, 18 * c.k).padding(.vertical, 14 * c.k)
        }
    }

    // An iPad's widest widget: on the left the same as the large one shows on top, with the whole picture under it, and the cards on the right.
    var extra: some View {
        let half = (c.W / 2).rounded(), w = c.W - half - 20, h = c.H - 40, a = min(160, (h - 12) * 0.56), b = h - 12 - a
        return HStack(alignment: .top, spacing: 0) {
            top(half - 32, 140).padding(.leading, 20).frame(width: half, alignment: .leading)
            VStack(spacing: 12) {
                if c.R != nil {
                    c.next(w, a)
                    c.tenDays(w, b, max(1, min(5, Int((b - 44) / 19))), 0)
                }
            }
            .frame(width: w, alignment: .top)
        }
        .padding(.vertical, 20)
        .frame(width: c.W, height: c.H, alignment: .topLeading)
    }

    var place: some View { c.line(c.here, 13 * c.k, .semibold, minScale: 0.8) }

    // Frog valley: the reading along the top and the sky below, so that the frog's face stays free between them.
    func frog(_ w: Double, _ h: Double) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack(alignment: .top, spacing: 10) {
                c.bigTemp(28 * c.k)
                VStack(alignment: .leading, spacing: 0) { place; hlView(c.R) }.frame(maxWidth: .infinity, alignment: .leading)
                c.buttons
            }
            Spacer(minLength: 0)
            HStack(spacing: 6) {
                if let R = c.R {
                    c.icon(skyIcon(R.cur.code, R.cur.day), 17 * c.k, label: "Sky")
                    c.line(word(R.cur.code), 15 * c.k, minScale: 0.8)
                    Spacer(minLength: 0)
                    c.soft(R.stale ? c.saved(R) : c.sunWord(R), 15 * c.k, minScale: 0.8, mono: true)
                }
            }
            .frame(height: 18)
        }
        .frame(width: w, height: h)
    }

    func hlView(_ R: Reading?) -> AnyView {
        if let R {
            // the larger ones say it below, in the sunset's place
            if R.stale, c.fam == .systemSmall { return AnyView(c.soft(c.saved(R), 13 * c.k, minScale: 0.8, mono: true)) }
            return AnyView(c.hiLo(R, 13 * c.k))
        }
        return AnyView(c.soft(c.notice.more, 13 * c.k, minScale: 0.8))
    }
}

// The picture behind the words. On an iPad's widest widget it fills the left half, and its blurred mirror image runs on under the cards.
struct Backdrop: View {
    let L: Look
    let fam: WidgetFamily

    var body: some View {
        GeometryReader { g in
            let W = g.size.width, H = g.size.height, half = (W / 2).rounded()
            ZStack(alignment: .topLeading) {
                Color(hex: L.bg)
                if let old = L.old {
                    LinearGradient(colors: old.bg.map { Color(hex: $0) }, startPoint: .top, endPoint: .bottom)
                    if W > 0, H > 0 { hills(W, (H / 2).rounded(), old.land).offset(y: H - (H / 2).rounded()) }
                } else if fam == .systemExtraLarge {
                    picture(half, H)
                    picture(half, H).scaleEffect(x: -1, y: 1).blur(radius: 14, opaque: true).offset(x: half) // soft, so nothing in it shows twice
                } else {
                    picture(W, H)
                }
            }
        }
        .accessibilityHidden(true)
    }

    @ViewBuilder func picture(_ w: Double, _ h: Double) -> some View {
        if w > 0, h > 0, let i = Pics.image(L.picture, small: fam == .systemSmall, aspect: w / h) {
            Image(uiImage: i).resizable().scaledToFill().frame(width: w + 0.5, height: h, alignment: .top).clipped()
        }
    }
}

// The Lock Screen: the weather now, today's high and low, and the chance of rain. The phone picks the colours.
// Nothing here is dimmed: over a photo, a .secondary style is about half see-through and hard to read. Size and weight tell the parts apart.
struct LockViews {
    let f: Lock?
    let notice: Notice

    var icon: String { f.map { skyIcon($0.code, $0.day) + ".fill" } ?? (notice.title == "Offline" ? "wifi.slash" : "cloud.sun.fill") }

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
            .accessibilityLabel(notice.spoken)
        }
    }

    @ViewBuilder var rectangular: some View {
        if let f {
            VStack(alignment: .leading, spacing: 0) {
                HStack(spacing: 5) {
                    Image(systemName: icon).font(.system(size: 17))
                    Text("\(f.temp)°").font(.system(size: 20, weight: .semibold)).lineLimit(1).layoutPriority(1)
                    if let saved = f.saved(is12: Units.is12) {
                        Text(saved).font(.system(size: 12)).lineLimit(1).minimumScaleFactor(0.7)
                    }
                }
                Text(f.sky).font(.system(size: 16)).lineLimit(1).minimumScaleFactor(0.65)
                (Text(f.range).fontWeight(.medium) + Text(f.chance.map { "  " + $0 } ?? "")).font(.system(size: 16)).lineLimit(1).minimumScaleFactor(0.65)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(f.spoken)
        } else {
            VStack(alignment: .leading, spacing: 0) {
                HStack(spacing: 5) {
                    Image(systemName: icon).font(.system(size: 15))
                    Text(notice.title).font(.system(size: 16, weight: .semibold)).lineLimit(1).minimumScaleFactor(0.8)
                }
                Text(notice.more).font(.system(size: 16)).lineLimit(2).minimumScaleFactor(0.8)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(notice.spoken)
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
            Label(notice.title, systemImage: icon).accessibilityLabel(notice.spoken)
        }
    }
}

struct EntryView: View {
    let entry: Entry
    @Environment(\.widgetFamily) var fam
    @Environment(\.colorScheme) var scheme
    @Environment(\.widgetRenderingMode) var mode

    var lock: LockViews { LockViews(f: Lock(entry.wx, now: entry.date.ms, celsius: Units.celsius), notice: entry.notice) }

    var body: some View {
        switch fam {
        case .accessoryCircular: lock.circular.containerBackground(for: .widget) { Color.clear }
        case .accessoryRectangular: lock.rectangular.containerBackground(for: .widget) { Color.clear }
        case .accessoryInline: lock.inline.containerBackground(for: .widget) { Color.clear }
        default:
            let R = read(entry.wx, now: entry.date.ms)
            let L = lookOf(entry.choice, R, dark: scheme == .dark, plain: mode != .fullColor)
            GeometryReader { g in
                WidgetBody(c: Ctx(W: g.size.width, H: g.size.height, fam: fam, L: L, R: R, choice: entry.choice, place: entry.place, notice: entry.notice,
                                  now: entry.date.ms, isC: Units.celsius, is12: Units.is12, zone: TimeZone(identifier: R?.w.zone ?? "") ?? .current))
            }
            .foregroundColor(Color(hex: L.tx))
            .tint(Color(hex: L.acc))
            .containerBackground(for: .widget) { Backdrop(L: L, fam: fam) }
        }
    }
}
