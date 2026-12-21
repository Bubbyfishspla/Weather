import SwiftUI
import WebKit
import CoreLocation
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
            if p == .background { WidgetCenter.shared.reloadAllTimelines() }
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

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url else { return }
        var path = url.path
        if path.isEmpty || path.hasSuffix("/") { path += "index.html" }
        let file = root.appendingPathComponent(String(path.drop { $0 == "/" })).standardizedFileURL
        guard file.path.hasPrefix(root.standardizedFileURL.path), let data = try? Data(contentsOf: file) else {
            let r = HTTPURLResponse(url: url, statusCode: 404, httpVersion: "HTTP/1.1", headerFields: ["Content-Type": "text/plain"])!
            task.didReceive(r)
            task.didReceive(Data("Not found".utf8))
            task.didFinish()
            return
        }
        let type = Self.types[file.pathExtension.lowercased()] ?? "application/octet-stream"
        let r = HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1",
                                headerFields: ["Content-Type": type, "Content-Length": "\(data.count)", "Cache-Control": "no-cache", "Access-Control-Allow-Origin": "*"])!
        task.didReceive(r)
        task.didReceive(data)
        task.didFinish()
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
}

final class WebHost: NSObject, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler {
    weak var web: WKWebView?

    // Tells the page it runs as a home screen app, and hands its location requests to the phone.
    static let bridge = """
    (function(){
      try{Object.defineProperty(navigator,'standalone',{get:function(){return true},configurable:true})}catch(e){}
      var cbs={},n=0;
      function ask(ok,err,o,watch){var i=++n;cbs[i]={ok:ok,err:err,watch:watch};
        window.webkit.messageHandlers.geo.postMessage({id:i,watch:!!watch,high:!!(o&&o.enableHighAccuracy)});return i}
      window.__wxGeo=function(i,r){var c=cbs[i];if(!c)return;
        if(r.ok){c.ok&&c.ok({coords:{latitude:r.lat,longitude:r.lon,accuracy:r.acc,altitude:r.alt,altitudeAccuracy:null,heading:null,speed:null},timestamp:r.ts})}
        else{c.err&&c.err({code:r.code,message:r.msg,PERMISSION_DENIED:1,POSITION_UNAVAILABLE:2,TIMEOUT:3})}
        if(!c.watch)delete cbs[i]};
      var g={getCurrentPosition:function(a,b,o){ask(a,b,o,false)},watchPosition:function(a,b,o){return ask(a,b,o,true)},
        clearWatch:function(i){delete cbs[i];window.webkit.messageHandlers.geo.postMessage({clear:i})}};
      try{Object.defineProperty(navigator,'geolocation',{get:function(){return g},configurable:true})}catch(e){}
    })();
    """

    func make() -> WKWebView {
        let cfg = WKWebViewConfiguration()
        cfg.setURLSchemeHandler(BundleScheme(), forURLScheme: BundleScheme.scheme)
        cfg.allowsInlineMediaPlayback = true
        cfg.userContentController.addUserScript(WKUserScript(source: Self.bridge, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        cfg.userContentController.add(self, name: "geo")
        let w = WKWebView(frame: .zero, configuration: cfg)
        w.navigationDelegate = self
        w.uiDelegate = self
        w.isOpaque = false
        w.backgroundColor = UIColor(red: 0x12 / 255, green: 0x46 / 255, blue: 0x8c / 255, alpha: 1)
        w.scrollView.contentInsetAdjustmentBehavior = .never
        w.scrollView.bounces = false
        w.allowsBackForwardNavigationGestures = true
        if #available(iOS 16.4, *) { w.isInspectable = true }
        w.load(URLRequest(url: URL(string: BundleScheme.scheme + "://localhost/index.html")!))
        web = w
        Geo.shared.reply = { [weak w] js in w?.evaluateJavaScript(js) }
        return w
    }

    // Location requests from the page.
    func userContentController(_ uc: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let b = message.body as? [String: Any] else { return }
        if let c = b["clear"] as? Int { Geo.shared.clear(c); return }
        guard let id = b["id"] as? Int else { return }
        Geo.shared.request(id: id, watch: b["watch"] as? Bool ?? false, high: b["high"] as? Bool ?? false)
    }

    // The app's own pages open inside it; any other site opens in Safari.
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url else { return decisionHandler(.cancel) }
        if url.scheme == BundleScheme.scheme || url.scheme == "about" || url.scheme == "blob" || url.scheme == "data" { return decisionHandler(.allow) }
        if action.targetFrame?.isMainFrame ?? true, ["http", "https", "mailto", "tel", "sms", "maps"].contains(url.scheme ?? "") {
            UIApplication.shared.open(url)
            return decisionHandler(.cancel)
        }
        decisionHandler(.allow)
    }

    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = action.request.url {
            if url.scheme == BundleScheme.scheme { webView.load(action.request) } else { UIApplication.shared.open(url) }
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
    private var once: Set<Int> = [], watches: Set<Int> = []
    var reply: ((String) -> Void)?

    override init() {
        super.init()
        m.delegate = self
        m.desiredAccuracy = kCLLocationAccuracyHundredMeters
    }

    func askOnce() {
        if m.authorizationStatus == .notDetermined { m.requestWhenInUseAuthorization() }
    }

    func request(id: Int, watch: Bool, high: Bool) {
        if watch { watches.insert(id) } else { once.insert(id) }
        m.desiredAccuracy = high ? kCLLocationAccuracyBest : kCLLocationAccuracyHundredMeters
        switch m.authorizationStatus {
        case .notDetermined: m.requestWhenInUseAuthorization()
        case .denied, .restricted: fail(code: 1, msg: "Location is off for Weather DX in Settings.")
        default: start()
        }
    }

    func clear(_ id: Int) {
        watches.remove(id)
        if watches.isEmpty { m.stopUpdatingLocation() }
    }

    private func start() {
        if watches.isEmpty { m.requestLocation() } else { m.startUpdatingLocation() }
    }

    func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
        switch manager.authorizationStatus {
        case .authorizedWhenInUse, .authorizedAlways:
            if !once.isEmpty || !watches.isEmpty { start() }
            WidgetCenter.shared.reloadAllTimelines()
        case .denied, .restricted: fail(code: 1, msg: "Location is off for Weather DX in Settings.")
        default: break
        }
    }

    func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        guard let l = locations.last else { return }
        let js = "{ok:true,lat:\(l.coordinate.latitude),lon:\(l.coordinate.longitude),acc:\(l.horizontalAccuracy),alt:\(l.verticalAccuracy >= 0 ? "\(l.altitude)" : "null"),ts:\(Int(l.timestamp.timeIntervalSince1970 * 1000))}"
        send(js)
    }

    func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
        let denied = (error as? CLError)?.code == .denied
        fail(code: denied ? 1 : 2, msg: denied ? "Location is off for Weather DX in Settings." : "Your location could not be found.")
    }

    private func fail(code: Int, msg: String) {
        let text = msg.replacingOccurrences(of: "'", with: "\\'")
        send("{ok:false,code:\(code),msg:'\(text)'}", watchersToo: code == 1)
    }

    private func send(_ result: String, watchersToo: Bool = true) {
        let ids = Array(once) + (watchersToo ? Array(watches) : [])
        once.removeAll()
        for id in ids { reply?("window.__wxGeo(\(id),\(result))") }
    }
}
