import Foundation
import CoreLocation
import Network

// The widget's forecast, read from Open-Meteo, as the web widget keeps it. Times are milliseconds since 1970, as in the app.
typealias MS = Double

extension Date {
    var ms: MS { timeIntervalSince1970 * 1000 }
    init(ms: MS) { self.init(timeIntervalSince1970: ms / 1000) }
}

struct Hour: Codable { var at: MS; var temp: Double; var code: Int; var day: Bool; var pop: Int; var warn: String? = nil } // pop is -1 when the forecast has none
struct Day: Codable { var at: MS; var hi: Double; var lo: Double; var code: Int; var pop: Int; var rise: MS; var set: MS }
struct WX: Codable { var at: MS; var zone: String; var temp: Double; var feel: Double; var code: Int; var hours: [Hour]; var days: [Day]; var warns: [Warn]? = nil }
// A severe National Weather Service warning. A nil list in WX means that the warnings could not be read, or that this place has none to read.
struct Warn: Codable { var name: String; var from: MS; var to: MS }

// What the widget keeps between updates. It lives in the widget's own storage, so the widget needs nothing shared with the app
// and keeps working when the app is sideloaded without an App Group.
enum Store {
    static let d = UserDefaults.standard
    /// The look the button on the widget is on, by its place in NAMES (Looks.swift). Flyway until someone presses it.
    static var look: Int {
        get { (d.object(forKey: "look") as? Int).flatMap { (0..<12).contains($0) ? $0 : nil } ?? 5 }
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
    /// The closest city, for widgets that were asked to show it, and the spot it was looked up for.
    static var city: String {
        get { d.string(forKey: "city") ?? "" }
        set { d.set(newValue, forKey: "city") }
    }
    static var citySpot: CLLocationCoordinate2D? {
        get { point("cityLat", "cityLon") }
        set { if let v = newValue { d.set(v.latitude, forKey: "cityLat"); d.set(v.longitude, forKey: "cityLon") } }
    }
    static var spot: CLLocationCoordinate2D? {
        get { point("lat", "lon") }
        set { if let v = newValue { d.set(v.latitude, forKey: "lat"); d.set(v.longitude, forKey: "lon") } }
    }
    private static func point(_ a: String, _ b: String) -> CLLocationCoordinate2D? {
        d.object(forKey: a) == nil ? nil : CLLocationCoordinate2D(latitude: d.double(forKey: a), longitude: d.double(forKey: b))
    }
    static var wx: WX? {
        get { d.data(forKey: "wx").flatMap { try? JSONDecoder().decode(WX.self, from: $0) } }
        set { d.set(newValue.flatMap { try? JSONEncoder().encode($0) }, forKey: "wx") }
    }
}

/// JavaScript's Math.round, so the numbers match the web widget.
func jsRound(_ v: Double) -> Int { v.isFinite ? Int((min(max(v, -9999), 9999) + 0.5).rounded(.down)) : 0 }

// Weather words, as the app uses them.
func white(_ c: Int) -> Bool { (c >= 71 && c <= 77) || c == 85 || c == 86 }
func word(_ c: Int) -> String {
    c == 0 ? "Clear" : c == 1 ? "Mostly clear" : c == 2 ? "Partly cloudy" : c == 3 ? "Overcast" : c <= 48 ? "Fog" : c <= 55 ? "Drizzle"
        : c <= 57 ? "Freezing drizzle" : c <= 65 ? "Rain" : c <= 67 ? "Freezing rain" : c <= 77 ? "Snow" : c <= 82 ? "Showers" : c <= 86 ? "Snow showers" : "Thunderstorm"
}

enum Warnings {
    // The ones that need action now, the most urgent first. The Lock Screen names one while it lasts.
    static let severe = ["Tornado Warning", "Extreme Wind Warning", "Severe Thunderstorm Warning", "Hurricane Warning", "Typhoon Warning", "Hurricane Force Wind Warning", "Tropical Storm Warning",
        "Snow Squall Warning", "Blizzard Warning", "Ice Storm Warning", "Dust Storm Warning", "High Wind Warning", "Storm Warning", "Winter Storm Warning"]
    // the states, Hawaii, Puerto Rico, Guam and Samoa: nobody else's place is sent to the National Weather Service
    static func covers(_ lat: Double, _ lon: Double) -> Bool {
        let boxes: [[Double]] = [[23, 50, -130, -64], [50, 72, -180, -129], [17, 24, -162, -153], [16, 20, -68.5, -63.5], [12, 22, 143, 147], [-16, -13, -172, -167]]
        return boxes.contains { lat >= $0[0] && lat <= $0[1] && lon >= $0[2] && lon <= $0[3] }
    }
    /// The warnings for a place, or nil when they could not be read.
    static func load(lat: Double, lon: Double) async -> [Warn]? {
        guard covers(lat, lon), let url = URL(string: "https://api.weather.gov/alerts/active?point=" + String(format: "%.2f", lat) + "," + String(format: "%.2f", lon)) else { return nil }
        guard let (data, resp) = try? await Net.session.data(from: url),
              (resp as? HTTPURLResponse)?.statusCode == 200, data.count < 4_000_000,
              let j = try? JSONSerialization.jsonObject(with: data) as? [String: Any], let list = j["features"] as? [[String: Any]] else { return nil }
        let iso = ISO8601DateFormatter()
        var out: [Warn] = []
        for f in list.prefix(40) {
            guard let p = f["properties"] as? [String: Any], let name = p["event"] as? String, severe.contains(name) else { continue }
            func time(_ k: String) -> MS? { (p[k] as? String).flatMap { iso.date(from: $0)?.ms } }
            out.append(Warn(name: name, from: time("onset") ?? 0, to: time("ends") ?? time("expires") ?? Date().ms + 86_400_000)) // one without an end must not stay on a phone that is offline for days
        }
        return out
    }
}

enum Forecast {
    struct Failed: Error { let why: String }

    static func load(lat: Double, lon: Double, now: MS) async throws -> WX {
        async let warned = Warnings.load(lat: lat, lon: lon)
        let q = "https://api.open-meteo.com/v1/forecast?latitude=" + String(format: "%.2f", lat) + "&longitude=" + String(format: "%.2f", lon)
            + "&current=temperature_2m,apparent_temperature,weather_code"
            + "&hourly=temperature_2m,weather_code,is_day,precipitation_probability"
            + "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset&forecast_days=10&timezone=auto&timeformat=unixtime"
            + "&temperature_unit=fahrenheit"
        guard let url = URL(string: q) else { throw Failed(why: "bad address") }
        let (data, resp) = try await Net.session.data(from: url)
        guard (resp as? HTTPURLResponse)?.statusCode == 200, data.count < 2_000_000 else { throw Failed(why: "HTTP error") }
        guard let j = try JSONSerialization.jsonObject(with: data) as? [String: Any] else { throw Failed(why: "not JSON") }
        let h = j["hourly"] as? [String: Any] ?? [:], c = j["current"] as? [String: Any] ?? [:], y = j["daily"] as? [String: Any] ?? [:]

        func arr(_ o: [String: Any], _ k: String) -> [Double?] { (o[k] as? [Any])?.map { ($0 as? NSNumber)?.doubleValue } ?? [] }
        func num(_ o: [String: Any], _ k: String) -> Double { (o[k] as? NSNumber)?.doubleValue ?? 0 }
        func at(_ a: [Double?], _ k: Int) -> Double? { k < a.count ? a[k] : nil }
        // Whole numbers from the forecast, kept within a range so that a bad reply can never crash the widget.
        func whole(_ v: Double?, _ d: Int, _ top: Int) -> Int { v.flatMap { $0.isFinite ? Int(min(max($0, 0), Double(top))) : nil } ?? d }

        let ht = arr(h, "time").map { ($0 ?? 0) * 1000 }
        let hT = arr(h, "temperature_2m"), hC = arr(h, "weather_code"), hD = arr(h, "is_day"), hPop = arr(h, "precipitation_probability")
        func hourAt(_ k: Int) -> Hour {
            Hour(at: ht[k], temp: at(hT, k) ?? 0, code: whole(at(hC, k), 3, 99), day: (at(hD, k) ?? 1) == 1, pop: whole(at(hPop, k), -1, 100))
        }
        guard !ht.isEmpty else { throw Failed(why: "no hours") }
        let first = max(0, (ht.firstIndex { $0 > now } ?? -1) - 1)
        var hours: [Hour] = []
        // all of them, because without a connection the widget lives on what is saved; the last ones can come without values, and those are not 0 degrees
        for k in first..<ht.count {
            guard at(hT, k) != nil, at(hC, k) != nil else { break }
            hours.append(hourAt(k))
        }
        guard !hours.isEmpty else { throw Failed(why: "no values") }

        let yt = arr(y, "time"), yHi = arr(y, "temperature_2m_max"), yLo = arr(y, "temperature_2m_min"), yC = arr(y, "weather_code"),
            yPop = arr(y, "precipitation_probability_max"), yRise = arr(y, "sunrise"), ySet = arr(y, "sunset")
        var days: [Day] = []
        for k in 0..<yt.count {
            days.append(Day(at: (yt[k] ?? 0) * 1000, hi: at(yHi, k) ?? 0, lo: at(yLo, k) ?? 0, code: whole(at(yC, k), 3, 99), pop: whole(at(yPop, k), 0, 100),
                            rise: (at(yRise, k) ?? 0) * 1000, set: (at(ySet, k) ?? 0) * 1000))
        }
        guard !days.isEmpty else { throw Failed(why: "no days") }
        return WX(at: now, zone: j["timezone"] as? String ?? TimeZone.current.identifier, temp: num(c, "temperature_2m"), feel: num(c, "apparent_temperature"),
                  code: whole(num(c, "weather_code"), 3, 99), hours: hours, days: days, warns: await warned)
    }
}

/// What a widget calls the place it is at. spot: the name Apple has for that very spot, as it always was, which can be a short name for a base or a campus. city: the closest city. here: "Current location".
enum Naming: String {
    case spot, city, here
    static let hereWords = "Current location"

    func words(spot: String, city: String) -> String {
        switch self {
        case .spot: return spot
        case .city: return city.isEmpty ? Self.hereWords : city
        case .here: return Self.hereWords
        }
    }

    /// The city in OpenStreetMap's answer. On a base or in open country it often knows only the county, and that is no city.
    static func city(osm data: Data) -> String? {
        let a = (object(data)?["address"] as? [String: Any]) ?? [:]
        return ["city", "town", "village"].lazy.compactMap { clean(a[$0]) }.first
    }
    /// The place the National Weather Service names a point by: the closest one on its list.
    static func city(nws data: Data) -> String? {
        let p = object(data)?["properties"] as? [String: Any], r = p?["relativeLocation"] as? [String: Any], q = r?["properties"] as? [String: Any]
        return clean(q?["city"])
    }
    private static func object(_ d: Data) -> [String: Any]? { try? JSONSerialization.jsonObject(with: d) as? [String: Any] }
    private static func clean(_ v: Any?) -> String? {
        guard let s = (v as? String)?.trimmingCharacters(in: .whitespacesAndNewlines), !s.isEmpty else { return nil }
        return String(s.prefix(60))
    }
}

/// Why the last try brought no new forecast. offline: the phone has no connection.
enum Trouble { case offline, other }

/// What a widget says when it has no weather for this hour.
struct Notice: Equatable {
    let title: String, more: String
    init(_ t: Trouble?, had: Bool) {
        switch t {
        case .offline: title = "Offline"; more = had ? "Saved forecast ran out" : "No saved forecast"
        case .other: title = "No forecast yet"; more = "Will try again soon"
        case nil: title = "Finding you"; more = "Getting the forecast"
        }
    }
    var spoken: String { title + ". " + more + "." }
}

/// When a forecast was saved, for one that is over an hour old: "Saved 2:05 PM", with the day once that isn't today. A time stays true however long the phone keeps the widget as it is.
/// short leaves the time out once the day is there, for the Lock Screen.
func savedAt(_ at: MS, now: MS, zone: TimeZone, is12: Bool, short: Bool = false) -> String {
    var cal = Calendar(identifier: .gregorian)
    cal.timeZone = zone
    let f = DateFormatter()
    f.locale = is12 ? .current : Locale(identifier: "en_GB")
    f.timeZone = zone
    let clock = is12 ? "h:mm a" : "HH:mm"
    f.dateFormat = cal.isDate(Date(ms: at), inSameDayAs: Date(ms: now)) ? clock : now - at < 6 * 86_400_000 ? (short ? "EEE" : "EEE " + clock) : "MMM d"
    return "Saved " + f.string(from: Date(ms: at))
}

// What the widget reads at a moment: the hour that has begun (or the live reading if under an hour old), today, and where the sun is.
enum Phase: String { case dawn, day, night }
/// It is nil without a forecast for this hour: the last hour that was saved is never shown as the weather now.
struct Reading {
    let w: WX; let s: Int; let cur: Hour; let today: Day; let up: Bool; let phase: Phase; let from: MS; let to: MS; let p: Double; let stale: Bool
}

func read(_ wx: WX?, now: MS) -> Reading? {
    guard let w = wx, let last = w.hours.last, !w.days.isEmpty, now < last.at + 3_600_000 else { return nil }
    var s = 0, k = 0
    for (j, x) in w.hours.enumerated() where x.at <= now { s = j }
    for (j, x) in w.days.enumerated() where x.at <= now { k = j }
    var cur = w.hours[s]
    if now - w.at < 3_600_000 { cur.temp = w.temp; cur.code = w.code }
    // a warning counts from its start to its end, so an entry drawn ahead of time drops it on time
    let on = (w.warns ?? []).filter { $0.from <= now && now < $0.to }
    cur.warn = Warnings.severe.first { name in on.contains { $0.name == name } }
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

// What the Lock Screen shows: the temperature, the sky in words, today's high and low, and the chance of rain. It is nil without a forecast for this hour.
struct Lock {
    let temp: Int, hi: Int, lo: Int
    let spot: Double // where the temperature sits between the low (0) and the high (1); a reading outside them stays at the end
    let sky: String, code: Int, day: Bool
    let rain: Int?, wet: String // the highest chance for the rest of today, and whether it would fall as rain or snow
    let old: MS? // when the forecast was read, if that is over an hour ago
    let zone: TimeZone
    let now: MS

    init?(_ wx: WX?, now: MS, celsius: Bool) {
        guard let R = read(wx, now: now) else { return nil }
        func deg(_ v: Double) -> Int { jsRound(celsius ? (v - 32) * 5 / 9 : v) }
        let c = R.cur, d = R.today
        temp = deg(c.temp); hi = deg(d.hi); lo = deg(d.lo)
        spot = d.hi > d.lo ? min(1, max(0, (c.temp - d.lo) / (d.hi - d.lo))) : 0.5
        sky = c.warn ?? Lock.words(c.code)
        code = c.code; day = c.day
        let midnight = R.w.days.first { $0.at > d.at }?.at ?? d.at + 86_400_000
        let top = R.w.hours[R.s...].filter { $0.at < midnight && $0.pop >= 0 }.max { $0.pop < $1.pop }
        rain = top?.pop
        wet = top.map { white($0.code) || ($0.code < 51 && $0.temp <= 32) } == true ? "snow" : "rain"
        old = R.stale ? R.w.at : nil
        zone = TimeZone(identifier: R.w.zone) ?? .current
        self.now = now
    }

    // The app's words, with how hard it falls.
    static func words(_ c: Int) -> String {
        switch c {
        case 51: return "Light drizzle"
        case 55: return "Heavy drizzle"
        case 56, 57: return "Freezing drizzle"
        case 61: return "Light rain"
        case 65: return "Heavy rain"
        case 66, 67: return "Freezing rain"
        case 71: return "Light snow"
        case 75: return "Heavy snow"
        case 80: return "Light showers"
        case 82: return "Heavy showers"
        default: return word(c)
        }
    }

    var range: String { "H:\(hi)° L:\(lo)°" }
    func saved(is12: Bool) -> String? { old.map { savedAt($0, now: now, zone: zone, is12: is12, short: true) } }
    var chance: String? { rain.map { "\($0)% \(wet)" } }
    /// For VoiceOver.
    var spoken: String {
        var s = "\(temp) degrees, \(sky). High \(hi), low \(lo)."
        if let rain { s += " \(rain) percent chance of \(wet) today." }
        if let old { let h = Int((now - old) / 3_600_000); s += " Saved forecast from \(h) hour\(h == 1 ? "" : "s") ago." }
        return s
    }
}

// Finds the phone. The widget asks Core Location itself (the app's location permission covers it), and keeps the last place it found.
@MainActor final class Locator: NSObject, CLLocationManagerDelegate {
    private let m = CLLocationManager()
    private var cont: CheckedContinuation<CLLocation?, Never>?

    func current(maxAge: TimeInterval = 600, wait: Double = 8) async -> CLLocation? {
        if let l = m.location, -l.timestamp.timeIntervalSinceNow < maxAge { return l }
        guard m.isAuthorizedForWidgetUpdates else { return m.location }
        m.delegate = self
        m.desiredAccuracy = kCLLocationAccuracyKilometer
        let got: CLLocation? = await withCheckedContinuation { (c: CheckedContinuation<CLLocation?, Never>) in
            self.cont = c
            self.m.requestLocation()
            Task { @MainActor in
                try? await Task.sleep(nanoseconds: UInt64(wait * 1e9))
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

/// Whether the phone says that it has no connection at all, as in airplane mode. It answers at once; a connection that is there but leads nowhere shows only when a request fails.
enum Net {
    /// Ten seconds for a whole answer, also when it comes in drop by drop.
    static let session: URLSession = {
        let c = URLSessionConfiguration.default
        c.timeoutIntervalForRequest = 10
        c.timeoutIntervalForResource = 10
        return URLSession(configuration: c)
    }()
    private final class Once: @unchecked Sendable { var done = false }
    static func down() async -> Bool {
        let m = NWPathMonitor(), q = DispatchQueue(label: "net")
        return await withCheckedContinuation { (c: CheckedContinuation<Bool, Never>) in
            let once = Once() // only touched on q
            let tell: @Sendable (Bool) -> Void = { v in if !once.done { once.done = true; m.cancel(); c.resume(returning: v) } }
            m.pathUpdateHandler = { p in tell(p.status == .unsatisfied) }
            m.start(queue: q)
            q.asyncAfter(deadline: .now() + 1) { tell(false) }
        }
    }
    /// Whether a request failed for want of a connection, and not because of the service.
    static func lost(_ e: Error) -> Bool {
        guard let u = e as? URLError else { return false }
        return [.notConnectedToInternet, .networkConnectionLost, .cannotFindHost, .cannotConnectToHost, .dnsLookupFailed, .timedOut, .dataNotAllowed, .internationalRoamingOff, .callIsActive].contains(u.code)
    }
}

// iOS gives a widget about 30 seconds to answer. If it is still waiting for a place or a forecast then, iOS stops it and asks again an hour later, and after a restart
// or an update of the app the widget stays an empty gray box until then. So every wait here is short, about 18 seconds in all, and without a connection there is none.
enum Loader {
    /// Gets a new forecast when the saved one is old or a refresh was asked for. Returns what stood in the way, or nil when the forecast is up to date.
    @MainActor static func update(now: MS) async -> Trouble? {
        if !Store.force, let o = Store.wx, now - o.at < 15 * 60_000 { return nil }
        if await Net.down() { return .offline } // a refresh that was asked for stays asked for
        Store.force = false
        let had = Store.spot, loc = await Locator().current(wait: had == nil ? 8 : 4)
        guard let here = loc?.coordinate ?? had else { return .other }
        let moved = loc.map { l in had.map { CLLocation(latitude: $0.latitude, longitude: $0.longitude).distance(from: l) > 2000 } ?? true } ?? false
        async let named = moved || Store.place.isEmpty ? town(here) : nil
        do {
            // the place, its name and its forecast change together, so a saved forecast keeps the name it was made for
            Store.wx = try await Forecast.load(lat: here.latitude, lon: here.longitude, now: now)
            let name = await named
            if moved || name != nil { Store.place = name ?? "" }
            Store.spot = here
            return nil
        } catch {
            return Net.lost(error) ? .offline : .other
        }
    }

    /// The closest city, only for a widget that shows it. The spot is sent to about a kilometer, which is close enough for a city. It is asked again after 2 km, or when the last try failed.
    @MainActor static func nameCity() async {
        guard let here = Store.spot else { return }
        if !Store.city.isEmpty, let c = Store.citySpot, CLLocation(latitude: c.latitude, longitude: c.longitude).distance(from: CLLocation(latitude: here.latitude, longitude: here.longitude)) <= 2000 { return }
        let at = String(format: "lat=%.2f&lon=%.2f", here.latitude, here.longitude), point = String(format: "%.2f,%.2f", here.latitude, here.longitude)
        async let a = quick("https://nominatim.openstreetmap.org/reverse?format=json&zoom=10&" + at)
        async let b = Warnings.covers(here.latitude, here.longitude) ? quick("https://api.weather.gov/points/" + point) : nil
        let osm = await a, nws = await b
        Store.city = osm.flatMap(Naming.city(osm:)) ?? nws.flatMap(Naming.city(nws:)) ?? "" // a city that is no longer the closest is not kept
        Store.citySpot = here
    }

    /// An answer within 4 seconds, or nil.
    private static func quick(_ address: String) async -> Data? {
        guard let url = URL(string: address) else { return nil }
        let ask = Task { try await Net.session.data(from: url).0 }, stop = Task { try await Task.sleep(nanoseconds: 4_000_000_000); ask.cancel() }
        defer { stop.cancel() }
        return try? await ask.value
    }

    /// The name of the town, or nil when it did not come within a few seconds.
    static func town(_ c: CLLocationCoordinate2D) async -> String? {
        let g = CLGeocoder(), stop = Task { try await Task.sleep(nanoseconds: 5_000_000_000); g.cancelGeocode() }
        defer { stop.cancel() }
        return (try? await g.reverseGeocodeLocation(CLLocation(latitude: c.latitude, longitude: c.longitude)))?.first.flatMap { $0.locality ?? $0.name }
    }
}
