import SwiftUI
import WebKit
import CoreLocation
import EventKit
import WidgetKit

// Weather DX as an iPhone and iPad app: the same web app, bundled inside and served from the app itself,
// with the phone's location passed in natively, and the widgets alongside.
@main
struct WeatherDXApp: App {
    @Environment(\.scenePhase) private var phase

    var body: some Scene {
        WindowGroup {
            WebScreen()
                .ignoresSafeArea()
                .background(Color(red: 0x12 / 255, green: 0x46 / 255, blue: 0x8c / 255))
                .onAppear { Geo.shared.askOnce() }
        }
        .onChange(of: phase) { _, p in
            // The widgets ask for the phone's location themselves; once the app has permission, let them try again.
            if p == .background {
                WidgetCenter.shared.reloadAllTimelines()
                LocalOnly.keepOutOfBackups(LocalOnly.webData)
            }
        }
    }
}

struct WebScreen: UIViewRepresentable {
    func makeCoordinator() -> WebHost { WebHost() }
    func makeUIView(context: Context) -> WKWebView { context.coordinator.make() }
    func updateUIView(_ view: WKWebView, context: Context) {}
}

/// Serves the bundled web app at wxapp://localhost/, so its pages, scripts and pictures load as they do on the web.
final class BundleScheme: NSObject, WKURLSchemeHandler {
    static let scheme = "wxapp"
    let root = Bundle.main.resourceURL!.appendingPathComponent("www", isDirectory: true)

    static let types: [String: String] = [
        "html": "text/html", "js": "text/javascript", "css": "text/css", "svg": "image/svg+xml", "png": "image/png", "jpg": "image/jpeg",
        "webp": "image/webp", "avif": "image/avif", "json": "application/json", "webmanifest": "application/manifest+json", "ico": "image/x-icon",
        "txt": "text/plain", "xml": "application/xml", "woff2": "font/woff2",
    ]

    /// The bundled file for a page address, or nil when the address points anywhere outside the web app's own folder.
    private func file(for url: URL) -> URL? {
        guard url.host == "localhost" else { return nil }
        var path = url.path
        if path.isEmpty || path.hasSuffix("/") { path += "index.html" }
        let base = root.standardizedFileURL.resolvingSymlinksInPath()
        let file = base.appendingPathComponent(String(path.drop { $0 == "/" })).standardizedFileURL.resolvingSymlinksInPath()
        return file.path.hasPrefix(base.path + "/") ? file : nil
    }

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url else { return task.didFailWithError(URLError(.badURL)) }
        guard let file = file(for: url), let data = try? Data(contentsOf: file, options: .mappedIfSafe) else {
            let r = HTTPURLResponse(url: url, statusCode: 404, httpVersion: "HTTP/1.1", headerFields: ["Content-Type": "text/plain"])!
            task.didReceive(r)
            task.didReceive(Data("Not found".utf8))
            task.didFinish()
            return
        }
        let type = Self.types[file.pathExtension.lowercased()] ?? "application/octet-stream"
        let r = HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1",
                                headerFields: ["Content-Type": type, "Content-Length": "\(data.count)", "Cache-Control": "no-cache", "Access-Control-Allow-Origin": "*", "X-Content-Type-Options": "nosniff"])!
        task.didReceive(r)
        task.didReceive(data)
        task.didFinish()
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
}

final class WebHost: NSObject, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler, WKScriptMessageHandlerWithReply {
    weak var web: WKWebView?

    // Tells the page it runs as a home screen app, and hands its location requests to the phone.
    static let bridge = """
    (function(){
      try{Object.defineProperty(navigator,'standalone',{get:function(){return true},configurable:true})}catch(e){}
      var cbs={},n=0;
      // what iOS allows: ask (its question is on screen), ok, rough (Precise Location is off) or off. where.js reads it and hears of each change
      window.__wxPerm=function(s){if(window.WXGEO===s)return;window.WXGEO=s;try{window.dispatchEvent(new Event('wxgeo'))}catch(e){}};
      function ask(ok,err,o,watch){var i=++n;cbs[i]={ok:ok,err:err,watch:watch};
        window.webkit.messageHandlers.geo.postMessage({id:i,watch:!!watch,high:!!(o&&o.enableHighAccuracy),precise:!!(o&&o.wxPrecise)});return i}
      window.__wxGeo=function(i,r){var c=cbs[i];if(!c)return;
        if(r.ok){c.ok&&c.ok({coords:{latitude:r.lat,longitude:r.lon,accuracy:r.acc,altitude:r.alt,altitudeAccuracy:null,heading:null,speed:null},timestamp:r.ts})}
        else{c.err&&c.err({code:r.code,message:r.msg,PERMISSION_DENIED:1,POSITION_UNAVAILABLE:2,TIMEOUT:3})}
        if(!c.watch)delete cbs[i]};
      var g={getCurrentPosition:function(a,b,o){ask(a,b,o,false)},watchPosition:function(a,b,o){return ask(a,b,o,true)},
        clearWatch:function(i){delete cbs[i];window.webkit.messageHandlers.geo.postMessage({clear:i})}};
      try{Object.defineProperty(navigator,'geolocation',{get:function(){return g},configurable:true})}catch(e){}
      window.webkit.messageHandlers.geo.postMessage({state:true});
    })();
    """

    func make() -> WKWebView {
        LocalOnly.keepOutOfBackups(LocalOnly.webData) // each time, because iOS can lose the mark
        let cfg = WKWebViewConfiguration()
        cfg.setURLSchemeHandler(BundleScheme(), forURLScheme: BundleScheme.scheme)
        cfg.allowsInlineMediaPlayback = true
        cfg.userContentController.addUserScript(WKUserScript(source: Self.bridge, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        cfg.userContentController.add(self, name: "geo")
        cfg.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: "cal")
        cfg.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: "google")
        cfg.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: "icon")
        cfg.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: "share")
        cfg.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: "widget")
        let w = WKWebView(frame: .zero, configuration: cfg)
        w.navigationDelegate = self
        w.uiDelegate = self
        w.isOpaque = false
        w.backgroundColor = UIColor(red: 0x12 / 255, green: 0x46 / 255, blue: 0x8c / 255, alpha: 1)
        w.scrollView.contentInsetAdjustmentBehavior = .never
        w.scrollView.bounces = false
        w.allowsBackForwardNavigationGestures = true
        #if DEBUG
        w.isInspectable = true // only in builds made for development, so nobody can read the page's storage through a cable
        #endif
        w.load(URLRequest(url: URL(string: BundleScheme.scheme + "://localhost/index.html")!))
        web = w
        Geo.shared.reply = { [weak w] js in w?.evaluateJavaScript(js) }
        return w
    }

    /// Only the app's own page may ask for the phone's location or calendar, or for a Google sign-in, never a frame or another site.
    private func isOwnPage(_ message: WKScriptMessage) -> Bool {
        let f = message.frameInfo
        return f.isMainFrame && f.securityOrigin.protocol == BundleScheme.scheme && f.securityOrigin.host == "localhost"
    }

    // Location requests from the page.
    func userContentController(_ uc: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.name == "geo", isOwnPage(message), let b = message.body as? [String: Any] else { return }
        if let c = b["clear"] as? Int { Geo.shared.clear(c); return }
        if b["state"] != nil { Geo.shared.newPage(); return }
        if b["settings"] != nil { // the person pressed Open Settings: iOS opens this app's own page there
            if let u = URL(string: UIApplication.openSettingsURLString) { UIApplication.shared.open(u) }
            return
        }
        guard let id = b["id"] as? Int else { return }
        Geo.shared.request(id: id, watch: b["watch"] as? Bool ?? false, high: b["high"] as? Bool ?? false, precise: b["precise"] as? Bool ?? false)
    }

    // Calendar requests from the page: the events of the next days, after iOS has asked the person, and signing in to Google Calendar.
    func userContentController(_ uc: WKUserContentController, didReceive message: WKScriptMessage, replyHandler: @escaping (Any?, String?) -> Void) {
        guard isOwnPage(message) else { return replyHandler(nil, "not allowed") }
        if message.name == "google" {
            let body = message.body as? [String: Any] ?? [:]
            Task { @MainActor in replyHandler(await GoogleSignIn.shared.handle(body), nil) }
            return
        }
        if message.name == "icon" {
            let pick = (message.body as? [String: Any])?["name"] as? String ?? ""
            guard UIApplication.shared.supportsAlternateIcons, pick == "classic" || Self.icons.contains(pick) else { return replyHandler(["ok": false], nil) }
            let name: String? = pick == "classic" ? nil : "Icon-" + pick
            if UIApplication.shared.alternateIconName == name { return replyHandler(["ok": true], nil) }
            UIApplication.shared.setAlternateIconName(name) { error in
                DispatchQueue.main.async { replyHandler(["ok": error == nil], nil) }
            }
            return
        }
        if message.name == "widget" { return replyHandler(widget(message.body as? [String: Any] ?? [:]), nil) }
        if message.name == "share" { return replyHandler(["ok": share(message.body as? [String: Any] ?? [:])], nil) }
        guard message.name == "cal" else { return replyHandler(nil, "not allowed") }
        let days = (message.body as? [String: Any])?["days"] as? Int ?? 180
        Calendars.shared.read(days: days) { replyHandler($0, nil) }
    }

    /// The background and the place's name Settings gives the widgets. An empty message only asks; look "own", and no name, leave them to each widget. ok is false when the app and its widgets share no folder.
    private func widget(_ b: [String: Any]) -> [String: Any] {
        var ok = WidgetPick.folder != nil
        if let look = b["look"] as? String {
            let name = (b["name"] as? String).flatMap { ["spot", "city", "here"].contains($0) ? $0 : nil }
            ok = look.count < 20 && WidgetPick.keep(look == "own" && name == nil ? nil : WidgetPick(look: look, version: b["version"] as? String, sun: b["sun"] as? String, name: name))
            WidgetCenter.shared.reloadAllTimelines()
        }
        let p = WidgetPick.read()
        return ["ok": ok, "look": p?.look ?? "own", "version": p?.version ?? "", "sun": p?.sun ?? "", "name": p?.name ?? ""]
    }

    /// Hands a PDF that the page made, a flight record, to the phone's own share sheet, where the person saves it or picks who gets it.
    private func share(_ b: [String: Any]) -> Bool {
        guard let name = b["name"] as? String, name.range(of: "^[a-z0-9-]{1,80}\\.pdf$", options: .regularExpression) != nil,
              let s = b["data"] as? String, s.count < 4_000_000, let data = Data(base64Encoded: s), data.starts(with: Data("%PDF-".utf8)) else { return false }
        let url = FileManager.default.temporaryDirectory.appendingPathComponent(name)
        guard (try? data.write(to: url, options: .atomic)) != nil else { return false }
        let sheet = UIActivityViewController(activityItems: [url], applicationActivities: nil)
        sheet.completionWithItemsHandler = { _, _, _, _ in try? FileManager.default.removeItem(at: url) }
        if let v = web { // an iPad shows it as a bubble that needs a place to point at
            sheet.popoverPresentationController?.sourceView = v
            sheet.popoverPresentationController?.sourceRect = CGRect(x: v.bounds.midX, y: v.bounds.midY, width: 1, height: 1)
            sheet.popoverPresentationController?.permittedArrowDirections = []
        }
        var top = UIApplication.shared.connectedScenes.compactMap { ($0 as? UIWindowScene)?.keyWindow }.first?.rootViewController
        while let p = top?.presentedViewController { top = p }
        guard let top else { return false }
        top.present(sheet, animated: true)
        return true
    }

    // the icons in Settings; scripts/icons.sh makes each one from the web app's own picture
    private static let icons: Set<String> = ["sky", "golden", "aurora", "storm", "chart", "topo", "sea", "night"]
    private static let outside: Set<String> = ["http", "https", "mailto", "tel", "sms", "maps"]

    // The app's own pages open inside it. A link the person taps to any other site opens in Safari; nothing else can leave the app or load in it.
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url, let scheme = url.scheme?.lowercased() else { return decisionHandler(.cancel) }
        if scheme == BundleScheme.scheme { return decisionHandler(url.host == "localhost" ? .allow : .cancel) }
        if action.navigationType == .linkActivated, Self.outside.contains(scheme) { UIApplication.shared.open(url) }
        decisionHandler(.cancel)
    }

    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = action.request.url, let scheme = url.scheme?.lowercased() {
            if scheme == BundleScheme.scheme { webView.load(action.request) } else if Self.outside.contains(scheme) { UIApplication.shared.open(url) }
        }
        return nil
    }

    // alert, confirm and prompt, as the page uses them.
    private func present(_ a: UIAlertController) {
        var top = UIApplication.shared.connectedScenes.compactMap { ($0 as? UIWindowScene)?.keyWindow }.first?.rootViewController
        while let p = top?.presentedViewController { top = p }
        top?.present(a, animated: true)
    }

    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let a = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler() })
        present(a)
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let a = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "Cancel", style: .cancel) { _ in completionHandler(false) })
        a.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler(true) })
        present(a)
    }

    func webView(_ webView: WKWebView, runJavaScriptTextInputPanelWithPrompt prompt: String, defaultText: String?, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (String?) -> Void) {
        let a = UIAlertController(title: nil, message: prompt, preferredStyle: .alert)
        a.addTextField { $0.text = defaultText }
        a.addAction(UIAlertAction(title: "Cancel", style: .cancel) { _ in completionHandler(nil) })
        a.addAction(UIAlertAction(title: "OK", style: .default) { [weak a] _ in completionHandler(a?.textFields?.first?.text) })
        present(a)
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { webView.reload() }
}

/// The phone's location for the page. The widgets use the same permission, so the app asks once when it first opens.
final class Geo: NSObject, CLLocationManagerDelegate {
    static let shared = Geo()
    private let m = CLLocationManager()
    private var once: Set<Int> = [], watches: [Int: Bool] = [:] // each watch, and whether it asked for the phone's best
    private var asking = false // iOS's question about the exact position is on screen
    var reply: ((String) -> Void)?

    override init() {
        super.init()
        m.delegate = self
        m.desiredAccuracy = kCLLocationAccuracyHundredMeters
    }

    func askOnce() {
        if m.authorizationStatus == .notDetermined { m.requestWhenInUseAuthorization() }
    }

    /// The page has just started, perhaps again: nobody waits for the answers to an earlier one's questions.
    func newPage() {
        once = []; watches = [:]
        m.stopUpdatingLocation()
        tell()
    }

    /// Tells the page what iOS allows.
    func tell() {
        let s: String
        switch m.authorizationStatus {
        case .notDetermined: s = "ask"
        case .denied, .restricted: s = "off"
        default: s = asking ? "ask" : m.accuracyAuthorization == .reducedAccuracy ? "rough" : "ok"
        }
        reply?("window.__wxPerm&&__wxPerm('\(s)')")
    }

    /// precise: the person asked to be found just now, so with Precise Location off iOS may ask whether this one time can be exact.
    func request(id: Int, watch: Bool, high: Bool, precise: Bool) {
        if watch { watches[id] = high } else { once.insert(id) }
        m.desiredAccuracy = high || watches.values.contains(true) ? kCLLocationAccuracyBest : kCLLocationAccuracyHundredMeters
        if precise, !asking, m.authorizationStatus == .authorizedWhenInUse || m.authorizationStatus == .authorizedAlways, m.accuracyAuthorization == .reducedAccuracy {
            asking = true
            m.requestTemporaryFullAccuracyAuthorization(withPurposeKey: "Exact") { [weak self] _ in
                DispatchQueue.main.async { self?.asking = false; self?.tell() }
            }
        }
        tell()
        switch m.authorizationStatus {
        case .notDetermined: m.requestWhenInUseAuthorization()
        case .denied, .restricted: fail(code: 1, msg: "Location is off for Weather DX in Settings.")
        default: start()
        }
    }

    func clear(_ id: Int) {
        watches[id] = nil
        if watches.isEmpty { m.stopUpdatingLocation() }
    }

    private func start() {
        if watches.isEmpty { m.requestLocation() } else { m.startUpdatingLocation() }
    }

    func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
        tell()
        switch manager.authorizationStatus {
        case .authorizedWhenInUse, .authorizedAlways:
            if !once.isEmpty || !watches.isEmpty { start() }
            WidgetCenter.shared.reloadAllTimelines()
        case .denied, .restricted: fail(code: 1, msg: "Location is off for Weather DX in Settings.")
        default: break
        }
    }

    func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        guard let l = locations.last, l.horizontalAccuracy >= 0 else { return } // below zero: the place itself is not known
        let js = "{ok:true,lat:\(l.coordinate.latitude),lon:\(l.coordinate.longitude),acc:\(l.horizontalAccuracy),alt:\(l.verticalAccuracy >= 0 ? "\(l.altitude)" : "null"),ts:\(Int(l.timestamp.timeIntervalSince1970 * 1000))}"
        send(js)
    }

    func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
        // Apart from "denied" this can pass, and iOS goes on trying for a watch, so only those who asked once hear of it.
        let denied = (error as? CLError)?.code == .denied
        fail(code: denied ? 1 : 2, msg: denied ? "Location is off for Weather DX in Settings." : "Your location could not be found.")
    }

    private func fail(code: Int, msg: String) {
        let text = msg.replacingOccurrences(of: "'", with: "\\'")
        send("{ok:false,code:\(code),msg:'\(text)'}", watchersToo: code == 1)
    }

    private func send(_ result: String, watchersToo: Bool = true) {
        let ids = Array(once) + (watchersToo ? Array(watches.keys) : [])
        once.removeAll()
        for id in ids { reply?("window.__wxGeo(\(id),\(result))") }
    }
}

/// The phone's own calendar for the Activities page. It is read only when the person links it, and the events stay on the phone.
final class Calendars {
    static let shared = Calendars()
    private let store = EKEventStore()

    func read(days: Int, done: @escaping ([String: Any]) -> Void) {
        let finish: ([String: Any]) -> Void = { r in DispatchQueue.main.async { done(r) } }
        switch EKEventStore.authorizationStatus(for: .event) {
        case .fullAccess: load(days, finish)
        case .notDetermined:
            store.requestFullAccessToEvents { ok, _ in
                if ok { self.load(days, finish) } else { finish(["ok": false, "why": "denied"]) }
            }
        default: finish(["ok": false, "why": "denied"])
        }
    }

    private func load(_ days: Int, _ finish: @escaping ([String: Any]) -> Void) {
        DispatchQueue.global(qos: .userInitiated).async {
            let cal = Calendar(identifier: .gregorian), from = cal.startOfDay(for: Date())
            let to = from.addingTimeInterval(Double(min(max(days, 1), 366)) * 86_400)
            // Birthdays and public holidays are not plans.
            let calendars = self.store.calendars(for: .event).filter {
                $0.type != .birthday && !($0.type == .subscription && $0.title.localizedCaseInsensitiveContains("holiday"))
            }
            guard !calendars.isEmpty else { return finish(["ok": true, "events": [[String: Any]]()]) }
            let day = DateFormatter()
            day.calendar = cal
            day.locale = Locale(identifier: "en_US_POSIX")
            day.dateFormat = "yyyy-MM-dd"
            let found = self.store.events(matching: self.store.predicateForEvents(withStart: from, end: to, calendars: calendars))
                .filter { $0.status != .canceled }
                .sorted { $0.startDate < $1.startDate }
                .prefix(400)
            let events: [[String: Any]] = found.map { e in
                let start: Date = e.startDate, end: Date = max(e.endDate, e.startDate)
                let lines = (e.location ?? "").split(separator: "\n").map { $0.trimmingCharacters(in: .whitespaces) }.filter { !$0.isEmpty }
                var o: [String: Any] = [
                    "id": "\(e.calendarItemIdentifier)-\(Int(start.timeIntervalSince1970))",
                    "t": String((e.title ?? "").prefix(120)),
                    "loc": String((lines.first ?? "").prefix(200)),
                    "all": e.isAllDay ? 1 : 0,
                ]
                // The whole address names the town. A place picked from Maps also has its exact spot, so it never has to be looked up.
                if lines.count > 1 { o["adr"] = String(lines.joined(separator: ", ").prefix(200)) }
                if let c = e.structuredLocation?.geoLocation?.coordinate, CLLocationCoordinate2DIsValid(c), c.latitude != 0 || c.longitude != 0 {
                    o["at"] = ["lat": (c.latitude * 1000).rounded() / 1000, "lon": (c.longitude * 1000).rounded() / 1000]
                }
                if e.isAllDay {
                    o["s"] = day.string(from: start)
                    o["e"] = day.string(from: max(start, end.addingTimeInterval(-1)))
                } else {
                    o["s"] = Int(start.timeIntervalSince1970 * 1000)
                    o["e"] = Int(end.timeIntervalSince1970 * 1000)
                }
                return o
            }
            finish(["ok": true, "events": events])
        }
    }
}
