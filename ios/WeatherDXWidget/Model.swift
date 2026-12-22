import Foundation
import CoreLocation

// The widget's forecast, read from Open-Meteo, as the web widget keeps it. Times are milliseconds since 1970, as in the app.
typealias MS = Double

extension Date {
    var ms: MS { timeIntervalSince1970 * 1000 }
    init(ms: MS) { self.init(timeIntervalSince1970: ms / 1000) }
}

struct Hour: Codable { var at: MS; var temp: Double; var code: Int; var day: Bool; var pop: Int; var ws: Double; var g: Double; var st: Int; var warn: String? = nil }
struct Day: Codable { var at: MS; var hi: Double; var lo: Double; var code: Int; var pop: Int; var rise: MS; var set: MS }
struct WX: Codable { var at: MS; var zone: String; var temp: Double; var feel: Double; var code: Int; var ws: Double; var g: Double; var st: Int; var hours: [Hour]; var days: [Day]; var warns: [Warn]? = nil }
// A National Weather Service warning that matters to a drone. A nil list in WX means that the warnings could not be read, or that this place has none to read.
struct Warn: Codable { var name: String; var from: MS; var to: MS; var st: Int }

// What the widget keeps between updates. It lives in the widget's own storage, so the widget needs nothing shared with the app
// and keeps working when the app is sideloaded without an App Group.
enum Store {
    static let d = UserDefaults.standard
    static var look: Int? {
        get { d.object(forKey: "look") as? Int }
        set { d.set(newValue, forKey: "look") }
    }
    static var force: Bool {
        get { d.bool(forKey: "force") }
        set { d.set(newValue, forKey: "force") }
    }
    static var place: String {
        get { d.string(forKey: "place") ?? "" }
        set { d.set(newValue, forKey: "place") }
    }
    static var spot: CLLocationCoordinate2D? {
        get {
            guard d.object(forKey: "lat") != nil else { return nil }
            return CLLocationCoordinate2D(latitude: d.double(forKey: "lat"), longitude: d.double(forKey: "lon"))
        }
        set {
            if let v = newValue { d.set(v.latitude, forKey: "lat"); d.set(v.longitude, forKey: "lon") }
        }
    }
    static var wx: WX? {
        get { d.data(forKey: "wx").flatMap { try? JSONDecoder().decode(WX.self, from: $0) } }
        set { d.set(newValue.flatMap { try? JSONEncoder().encode($0) }, forKey: "wx") }
    }
}

// The weather part of Weather DX's drone call (Mid-size limits in mph: wind at 33 ft, gusts, wind at 400 ft), kept for the Lock Screen.
// The widget can't see flight restrictions, airspace, lightning or the drone picked in the app, so it speaks of the weather only and never says "Good to fly".
struct Raw { var ws: Double; var g: Double; var w120: Double?; var vis: Double?; var precip: Double?; var pop: Double?; var temp: Double; var dew: Double?; var lowC: Double?; var code: Int }
let MIDc: [Double] = [15, 20, 25], MIDx: [Double] = [22, 30, 35]

func fly(_ x: Raw) -> Int {
    var st = 0
    func up(_ n: Int) { st = max(st, n) }
    if let dew = x.dew, let low = x.lowC, low >= 30 {
        let base = max(0, x.temp - dew) * 227
        if base < 900 { up(1) }
    }
    let w120 = x.w120 ?? -1
    if x.ws > MIDx[0] || x.g > MIDx[1] || w120 > MIDx[2] { up(2) }
    else if x.ws > MIDc[0] || x.g > MIDc[1] || w120 > MIDc[2] { up(1) }
    if let v = x.vis, v < 3 { up(2) }
    if (x.precip ?? 0) > 0.005 || (x.pop ?? 0) >= 60 { up(1) }
    // the same dangers the app counts: storms, freezing rain, snow, and heat or cold outside the 14 to 104 °F most drones are made for
    if x.code >= 95 { up((x.pop ?? 0) >= 25 || (x.precip ?? 0) > 0 ? 2 : 1) }
    else if [56, 57, 66, 67].contains(x.code) { up(2) }
    else if (71...77).contains(x.code) || x.code == 85 || x.code == 86 { up(1) }
    if x.temp < 14 || x.temp > 104 { up(2) }
    return st
}
let SAY = ["Weather OK", "Use caution", "Not recommended"], SHORT = ["Weather OK", "Use caution", "Don't fly"]
/// What the Lock Screen says: the warning by its name, or the call. Without a list of warnings it vouches for the wind alone.
func say(_ R: Reading, _ words: [String]) -> String { R.cur.warn ?? (R.cur.st == 0 && R.w.warns == nil ? "Wind OK" : words[R.cur.st]) }

enum Warnings {
    static let stop: Set<String> = ["Tornado Warning", "Severe Thunderstorm Warning", "Extreme Wind Warning", "High Wind Warning", "Dust Storm Warning", "Ice Storm Warning", "Blizzard Warning",
        "Snow Squall Warning", "Hurricane Warning", "Hurricane Force Wind Warning", "Tropical Storm Warning", "Typhoon Warning", "Storm Warning"]
    static let care: Set<String> = ["Tornado Watch", "Severe Thunderstorm Watch", "High Wind Watch", "Hurricane Watch", "Tropical Storm Watch", "Wind Advisory", "Lake Wind Advisory", "Dense Fog Advisory",
        "Freezing Fog Advisory", "Dust Advisory", "Blowing Dust Advisory", "Dense Smoke Advisory", "Winter Storm Warning"]
    // the states, Hawaii, Puerto Rico, Guam and Samoa: nobody else's place is sent to the National Weather Service
    static func covers(_ lat: Double, _ lon: Double) -> Bool {
        let boxes: [[Double]] = [[23, 50, -130, -64], [50, 72, -180, -129], [17, 24, -162, -153], [16, 20, -68.5, -63.5], [12, 22, 143, 147], [-16, -13, -172, -167]]
        return boxes.contains { lat >= $0[0] && lat <= $0[1] && lon >= $0[2] && lon <= $0[3] }
    }
    /// The warnings for a place, or nil when they could not be read.
    static func load(lat: Double, lon: Double) async -> [Warn]? {
        guard covers(lat, lon), let url = URL(string: "https://api.weather.gov/alerts/active?point=" + String(format: "%.2f", lat) + "," + String(format: "%.2f", lon)) else { return nil }
        guard let (data, resp) = try? await URLSession.shared.data(for: URLRequest(url: url, timeoutInterval: 10)),
              (resp as? HTTPURLResponse)?.statusCode == 200, data.count < 4_000_000,
              let j = try? JSONSerialization.jsonObject(with: data) as? [String: Any], let list = j["features"] as? [[String: Any]] else { return nil }
        let iso = ISO8601DateFormatter()
        var out: [Warn] = []
        for f in list.prefix(40) {
            guard let p = f["properties"] as? [String: Any], let name = p["event"] as? String else { continue }
            let st = stop.contains(name) ? 2 : (care.contains(name) ? 1 : 0)
            guard st > 0 else { continue }
            func time(_ k: String) -> MS? { (p[k] as? String).flatMap { iso.date(from: $0)?.ms } }
            out.append(Warn(name: name, from: time("onset") ?? 0, to: time("ends") ?? time("expires") ?? .greatestFiniteMagnitude, st: st))
        }
        return out
    }
}

enum Forecast {
    struct Failed: Error { let why: String }

    static func load(lat: Double, lon: Double, now: MS) async throws -> WX {
        async let warned = Warnings.load(lat: lat, lon: lon)
        let q = "https://api.open-meteo.com/v1/forecast?latitude=" + String(format: "%.2f", lat) + "&longitude=" + String(format: "%.2f", lon)
            + "&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,wind_gusts_10m"
            + "&hourly=temperature_2m,weather_code,is_day,precipitation_probability,precipitation,wind_speed_10m,wind_gusts_10m,wind_speed_120m,visibility,dew_point_2m,cloud_cover_low"
            + "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset&forecast_days=10&timezone=auto&timeformat=unixtime"
            + "&temperature_unit=fahrenheit&wind_speed_unit=mph&precipitation_unit=inch"
        guard let url = URL(string: q) else { throw Failed(why: "bad address") }
        let (data, resp) = try await URLSession.shared.data(for: URLRequest(url: url, timeoutInterval: 20))
        guard (resp as? HTTPURLResponse)?.statusCode == 200, data.count < 2_000_000 else { throw Failed(why: "HTTP error") }
        guard let j = try JSONSerialization.jsonObject(with: data) as? [String: Any] else { throw Failed(why: "not JSON") }
        // With rain in inches, Open-Meteo sends visibility in feet; it says which unit it used.
        let perMile = ((j["hourly_units"] as? [String: Any])?["visibility"] as? String) == "ft" ? 5280.0 : 1609.34
        let h = j["hourly"] as? [String: Any] ?? [:], c = j["current"] as? [String: Any] ?? [:], y = j["daily"] as? [String: Any] ?? [:]

        func arr(_ o: [String: Any], _ k: String) -> [Double?] { (o[k] as? [Any])?.map { ($0 as? NSNumber)?.doubleValue } ?? [] }
        func num(_ o: [String: Any], _ k: String) -> Double { (o[k] as? NSNumber)?.doubleValue ?? 0 }
        func at(_ a: [Double?], _ k: Int) -> Double? { k < a.count ? a[k] : nil }
        // Whole numbers from the forecast, kept within a range so that a bad reply can never crash the widget.
        func whole(_ v: Double?, _ d: Int, _ top: Int) -> Int { v.flatMap { $0.isFinite ? Int(min(max($0, 0), Double(top))) : nil } ?? d }

        let ht = arr(h, "time").map { ($0 ?? 0) * 1000 }
        let hT = arr(h, "temperature_2m"), hC = arr(h, "weather_code"), hD = arr(h, "is_day"), hPop = arr(h, "precipitation_probability"),
            hP = arr(h, "precipitation"), hWs = arr(h, "wind_speed_10m"), hG = arr(h, "wind_gusts_10m"), hW120 = arr(h, "wind_speed_120m"),
            hVis = arr(h, "visibility"), hDew = arr(h, "dew_point_2m"), hLow = arr(h, "cloud_cover_low")
        func raw(_ k: Int) -> Raw {
            Raw(ws: at(hWs, k) ?? 0, g: at(hG, k) ?? 0, w120: at(hW120, k), vis: at(hVis, k).map { $0 / perMile }, precip: at(hP, k),
                pop: at(hPop, k), temp: at(hT, k) ?? 0, dew: at(hDew, k), lowC: at(hLow, k), code: whole(at(hC, k), 3, 99))
        }
        func hourAt(_ k: Int) -> Hour {
            let x = raw(k)
            return Hour(at: ht[k], temp: x.temp, code: whole(at(hC, k), 3, 99), day: (at(hD, k) ?? 1) == 1, pop: whole(x.pop, 0, 100), ws: x.ws, g: x.g, st: fly(x))
        }
        guard !ht.isEmpty else { throw Failed(why: "no hours") }
        let first = max(0, (ht.firstIndex { $0 > now } ?? -1) - 1)
        var hours: [Hour] = []
        for k in first..<min(ht.count, first + 31) { hours.append(hourAt(k)) }

        var nowRaw = raw(first)
        nowRaw.ws = num(c, "wind_speed_10m"); nowRaw.g = num(c, "wind_gusts_10m"); nowRaw.temp = num(c, "temperature_2m"); nowRaw.code = whole(num(c, "weather_code"), 3, 99)

        let yt = arr(y, "time"), yHi = arr(y, "temperature_2m_max"), yLo = arr(y, "temperature_2m_min"), yC = arr(y, "weather_code"),
            yPop = arr(y, "precipitation_probability_max"), yRise = arr(y, "sunrise"), ySet = arr(y, "sunset")
        var days: [Day] = []
        for k in 0..<yt.count {
            days.append(Day(at: (yt[k] ?? 0) * 1000, hi: at(yHi, k) ?? 0, lo: at(yLo, k) ?? 0, code: whole(at(yC, k), 3, 99), pop: whole(at(yPop, k), 0, 100),
                            rise: (at(yRise, k) ?? 0) * 1000, set: (at(ySet, k) ?? 0) * 1000))
        }
        guard !days.isEmpty else { throw Failed(why: "no days") }
        return WX(at: now, zone: j["timezone"] as? String ?? TimeZone.current.identifier, temp: num(c, "temperature_2m"), feel: num(c, "apparent_temperature"),
                  code: whole(num(c, "weather_code"), 3, 99), ws: num(c, "wind_speed_10m"), g: num(c, "wind_gusts_10m"), st: fly(nowRaw), hours: hours, days: days, warns: await warned)
    }
}

// What the widget reads at a moment: the hour that has begun (or the live reading if under an hour old), today, and where the sun is.
enum Phase { case dawn, day, night }
struct Reading {
    let w: WX; let s: Int; let cur: Hour; let today: Day; let up: Bool; let phase: Phase; let from: MS; let to: MS; let p: Double; let stale: Bool
}

func read(_ wx: WX?, now: MS) -> Reading? {
    guard let w = wx, !w.hours.isEmpty, !w.days.isEmpty else { return nil }
    var s = 0, k = 0
    for (j, x) in w.hours.enumerated() where x.at <= now { s = j }
    for (j, x) in w.days.enumerated() where x.at <= now { k = j }
    var cur = w.hours[s]
    if now - w.at < 3_600_000 { cur.temp = w.temp; cur.code = w.code; cur.ws = w.ws; cur.g = w.g; cur.st = w.st }
    // a warning counts from its start to its end, so an entry drawn ahead of time drops it on time
    if let a = (w.warns ?? []).filter({ $0.from <= now && now < $0.to }).max(by: { $0.st < $1.st }) { cur.warn = a.name; cur.st = max(cur.st, a.st) }
    let today = w.days[k]
    let up = now >= today.rise && now < today.set
    let nearSun = abs(now - today.rise) < 2_700_000 || abs(now - today.set) < 2_700_000
    let phase: Phase = nearSun ? .dawn : (up ? .day : .night)
    let from: MS = up ? today.rise : (now < today.rise ? today.set - 86_400_000 : today.set)
    let nextRise: MS = k + 1 < w.days.count ? w.days[k + 1].rise : today.rise + 86_400_000
    let to: MS = up ? today.set : (now < today.rise ? today.rise : nextRise)
    let span = max(1, to - from)
    let p = min(1, max(0, (now - from) / span))
    return Reading(w: w, s: s, cur: cur, today: today, up: up, phase: phase, from: from, to: to, p: p, stale: now - w.at > 3_600_000)
}

// Finds the phone. The widget asks Core Location itself (the app's location permission covers it), and keeps the last place it found.
@MainActor final class Locator: NSObject, CLLocationManagerDelegate {
    private let m = CLLocationManager()
    private var cont: CheckedContinuation<CLLocation?, Never>?

    func current(maxAge: TimeInterval = 600) async -> CLLocation? {
        if let l = m.location, -l.timestamp.timeIntervalSinceNow < maxAge { return l }
        guard m.isAuthorizedForWidgetUpdates else { return m.location }
        m.delegate = self
        m.desiredAccuracy = kCLLocationAccuracyKilometer
        let got: CLLocation? = await withCheckedContinuation { (c: CheckedContinuation<CLLocation?, Never>) in
            self.cont = c
            self.m.requestLocation()
            Task { @MainActor in
                try? await Task.sleep(nanoseconds: 12_000_000_000)
                self.finish(nil)
            }
        }
        return got ?? m.location
    }

    private func finish(_ l: CLLocation?) {
        cont?.resume(returning: l)
        cont = nil
    }

    nonisolated func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        let l = locations.last
        Task { @MainActor in self.finish(l) }
    }

    nonisolated func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
        Task { @MainActor in self.finish(nil) }
    }
}

enum Loader {
    /// Gets a new forecast when the saved one is old or a refresh was asked for. Returns false when the forecast could not be loaded.
    @MainActor static func update(now: MS) async -> Bool {
        let old = Store.wx
        if !Store.force, let o = old, now - o.at < 15 * 60_000 { return true }
        Store.force = false
        let loc = await Locator().current()
        var spot = Store.spot
        if let l = loc {
            let moved = spot.map { CLLocation(latitude: $0.latitude, longitude: $0.longitude).distance(from: l) > 2000 } ?? true
            spot = l.coordinate
            Store.spot = l.coordinate
            if moved || Store.place.isEmpty {
                if let pm = try? await CLGeocoder().reverseGeocodeLocation(l).first {
                    Store.place = pm.locality ?? pm.name ?? ""
                }
            }
        }
        guard let here = spot else { return false }
        do {
            Store.wx = try await Forecast.load(lat: here.latitude, lon: here.longitude, now: now)
            return true
        } catch {
            return false
        }
    }
}
