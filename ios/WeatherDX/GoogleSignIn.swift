import AuthenticationServices
import CryptoKit
import Security
import UIKit

/// Google Calendar for the Activities page, read only. The person signs in on Google's own page in the system's sign-in sheet,
/// never inside the app. The lasting sign-in stays in this device's Keychain; the page is only given the pass that lasts an hour.
@MainActor
final class GoogleSignIn: NSObject, ASWebAuthenticationPresentationContextProviding {
    static let shared = GoogleSignIn()

    /// The only permissions the app may ask Google for: see events, and see which calendars there are.
    private static let allowed: Set<String> = [
        "https://www.googleapis.com/auth/calendar.events.readonly",
        "https://www.googleapis.com/auth/calendar.calendarlist.readonly",
    ]
    private static let suffix = ".apps.googleusercontent.com"
    private static let linkedKey = "googleLinked"

    private struct Pass { let token: String, scope: String, until: Date }
    private struct Kept: Codable { let id: String, refresh: String }
    private struct Failure: Error { let why: String }

    private var pass: Pass?
    private var session: ASWebAuthenticationSession?
    /// Nothing from Google is written to disk by the network layer.
    private let net: URLSession = {
        let c = URLSessionConfiguration.ephemeral
        c.timeoutIntervalForRequest = 20
        return URLSession(configuration: c)
    }()

    private override init() {
        super.init()
        // The Keychain outlives the app. After a reinstall the page no longer knows about the link, so the old sign-in goes too.
        if !UserDefaults.standard.bool(forKey: Self.linkedKey) { Self.forget() }
    }

    /// A request from the page: "in" to sign in, "token" for a pass, "out" to end the access.
    func handle(_ body: [String: Any]) async -> [String: Any] {
        do {
            switch body["do"] as? String {
            case "in": return try await signIn(id: body["id"] as? String ?? "", scope: body["scope"] as? String ?? "", hint: body["hint"] as? String ?? "")
            case "token": return try await token(fresh: body["fresh"] as? Bool ?? false)
            case "out": return ["ok": true, "revoked": await signOut()]
            default: return ["ok": false, "why": "google"]
            }
        } catch let f as Failure {
            return ["ok": false, "why": f.why]
        } catch {
            return ["ok": false, "why": "net"]
        }
    }

    private func reply(_ p: Pass) -> [String: Any] {
        ["ok": true, "token": p.token, "scope": p.scope, "secs": Int(p.until.timeIntervalSinceNow)]
    }

    // MARK: Signing in

    private func signIn(id: String, scope: String, hint: String) async throws -> [String: Any] {
        let name = id.hasSuffix(Self.suffix) ? String(id.dropLast(Self.suffix.count)) : ""
        let scopes = scope.split(separator: " ").map(String.init)
        guard !name.isEmpty, name.allSatisfy({ $0.isASCII && ($0.isLetter || $0.isNumber || $0 == "-") }),
              !scopes.isEmpty, Set(scopes).isSubset(of: Self.allowed), session == nil else { throw Failure(why: "google") }

        let verifier = Self.random(), state = Self.random()
        let scheme = "com.googleusercontent.apps." + name, back = scheme + ":/oauth2redirect"
        var c = URLComponents(string: "https://accounts.google.com/o/oauth2/v2/auth")!
        c.queryItems = [
            .init(name: "client_id", value: id),
            .init(name: "redirect_uri", value: back),
            .init(name: "response_type", value: "code"),
            .init(name: "scope", value: scopes.joined(separator: " ")),
            .init(name: "code_challenge", value: Self.base64url(Data(SHA256.hash(data: Data(verifier.utf8))))),
            .init(name: "code_challenge_method", value: "S256"),
            .init(name: "state", value: state),
            hint.isEmpty ? .init(name: "prompt", value: "select_account") : .init(name: "login_hint", value: hint),
        ]
        let answer = try await open(c.url!, scheme: scheme)
        var got: [String: String] = [:]
        for q in URLComponents(url: answer, resolvingAgainstBaseURL: false)?.queryItems ?? [] { got[q.name] = q.value }
        guard got["state"] == state else { throw Failure(why: "stray") }
        guard let code = got["code"] else { throw Failure(why: got["error"] == "access_denied" ? "no" : "google") }

        let r = try await post("token", [
            "client_id": id, "code": code, "code_verifier": verifier, "grant_type": "authorization_code", "redirect_uri": back,
        ])
        guard r.status == 200, let p = Self.pass(r.json) else { throw Failure(why: "google") }
        pass = p
        if let refresh = r.json["refresh_token"] as? String {
            UserDefaults.standard.set(true, forKey: Self.linkedKey)
            Self.keep(Kept(id: id, refresh: refresh))
        }
        return reply(p)
    }

    /// Google's page in the system's sign-in sheet, and the address it comes back to.
    private func open(_ url: URL, scheme: String) async throws -> URL {
        defer { session = nil }
        return try await withCheckedThrowingContinuation { (done: CheckedContinuation<URL, Error>) in
            let s = ASWebAuthenticationSession(url: url, callbackURLScheme: scheme) { answer, error in
                if let answer { return done.resume(returning: answer) }
                let closed = (error as? ASWebAuthenticationSessionError)?.code == .canceledLogin
                done.resume(throwing: Failure(why: closed ? "no" : "google"))
            }
            s.presentationContextProvider = self
            session = s
            // When the sheet can't open, the block above is called with the reason, so there is nothing to do here.
            s.start()
        }
    }

    nonisolated func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor {
        MainActor.assumeIsolated {
            UIApplication.shared.connectedScenes.compactMap { ($0 as? UIWindowScene)?.keyWindow }.first ?? ASPresentationAnchor()
        }
    }

    // MARK: The pass

    private func token(fresh: Bool) async throws -> [String: Any] {
        if !fresh, let p = pass, p.until.timeIntervalSinceNow > 60 { return reply(p) }
        pass = nil
        guard let kept = Self.kept() else { throw Failure(why: "signin") }
        let r = try await post("token", ["client_id": kept.id, "refresh_token": kept.refresh, "grant_type": "refresh_token"])
        if r.status == 200, let p = Self.pass(r.json) {
            pass = p
            return reply(p)
        }
        // Google says the sign-in is over: the person ended it in their account, or it was not used for months.
        if r.json["error"] as? String == "invalid_grant" || r.json["error"] as? String == "deleted_client" {
            Self.forget()
            throw Failure(why: "signin")
        }
        throw Failure(why: "busy")
    }

    /// Forgets the sign-in first, then asks Google to end the access. True when Google confirms there is none left.
    private func signOut() async -> Bool {
        let last = Self.kept()?.refresh ?? pass?.token
        pass = nil
        Self.forget()
        UserDefaults.standard.removeObject(forKey: Self.linkedKey)
        guard let last, let r = try? await post("revoke", ["token": last]) else { return false }
        return r.status == 200 || r.json["error"] as? String == "invalid_token"
    }

    private static func pass(_ j: [String: Any]) -> Pass? {
        guard let t = j["access_token"] as? String, let secs = j["expires_in"] as? Int else { return nil }
        return Pass(token: t, scope: j["scope"] as? String ?? "", until: Date().addingTimeInterval(Double(secs)))
    }

    private func post(_ path: String, _ form: [String: String]) async throws -> (status: Int, json: [String: Any]) {
        let plain = CharacterSet(charactersIn: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~")
        var r = URLRequest(url: URL(string: "https://oauth2.googleapis.com/" + path)!)
        r.httpMethod = "POST"
        r.setValue("application/x-www-form-urlencoded", forHTTPHeaderField: "Content-Type")
        r.httpBody = Data(form.map { $0 + "=" + ($1.addingPercentEncoding(withAllowedCharacters: plain) ?? "") }.joined(separator: "&").utf8)
        let (data, response) = try await net.data(for: r)
        return ((response as? HTTPURLResponse)?.statusCode ?? 0, (try? JSONSerialization.jsonObject(with: data)) as? [String: Any] ?? [:])
    }

    // MARK: Keychain

    private static let item: [String: Any] = [
        kSecClass as String: kSecClassGenericPassword,
        kSecAttrService as String: "google-calendar",
        kSecAttrAccount as String: "sign-in",
    ]

    private static func keep(_ k: Kept) {
        guard let data = try? JSONEncoder().encode(k) else { return }
        SecItemDelete(item as CFDictionary)
        // Readable only while the device is unlocked, and never copied to another device or a backup of one.
        SecItemAdd(item.merging([kSecValueData as String: data, kSecAttrAccessible as String: kSecAttrAccessibleWhenUnlockedThisDeviceOnly]) { $1 } as CFDictionary, nil)
    }

    private static func kept() -> Kept? {
        var out: CFTypeRef?
        guard SecItemCopyMatching(item.merging([kSecReturnData as String: true]) { $1 } as CFDictionary, &out) == errSecSuccess, let d = out as? Data else { return nil }
        return try? JSONDecoder().decode(Kept.self, from: d)
    }

    private static func forget() { SecItemDelete(item as CFDictionary) }

    // MARK: One-time values

    private static func random() -> String {
        var b = [UInt8](repeating: 0, count: 32)
        guard SecRandomCopyBytes(kSecRandomDefault, b.count, &b) == errSecSuccess else { return UUID().uuidString + UUID().uuidString }
        return base64url(Data(b))
    }

    private static func base64url(_ d: Data) -> String {
        d.base64EncodedString().replacingOccurrences(of: "+", with: "-").replacingOccurrences(of: "/", with: "_").replacingOccurrences(of: "=", with: "")
    }
}
