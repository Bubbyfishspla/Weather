import Foundation

/// The background and the place's name that Settings in the app give every Home Screen widget. The app writes it and the widgets read it, from a folder the two share (an App Group). It holds nothing else.
struct WidgetPick: Codable, Equatable {
    /// The look, its version and the time of day as the app's code calls them: "plains", "corn", "night". With "own" the background is left to each widget.
    var look: String
    var version: String?
    var sun: String?
    /// What the place is called: spot, city or here (Naming in Model.swift). Nil leaves that to each widget.
    var name: String? = nil

    static let group = "group.com.weatherdx.app"

    /// The names the group may have. SideStore signs the app again with the person's own Apple ID and puts their team's name behind the group's. The new name stands in the profile it adds to the app and to the widgets, and older versions also write it as ALTAppGroups.
    static func names(profile: Data?, listed: [String]) -> [String] {
        var all = listed
        // the profile is a signed envelope around a plain property list
        if let p = profile, let a = p.range(of: Data("<?xml".utf8)), let b = p.range(of: Data("</plist>".utf8), in: a.lowerBound..<p.endIndex),
           let d = try? PropertyListSerialization.propertyList(from: Data(p[a.lowerBound..<b.upperBound]), format: nil) as? [String: Any],
           let e = d["Entitlements"] as? [String: Any], let g = e["com.apple.security.application-groups"] as? [String] { all += g }
        return all.filter { $0 == group || $0.hasPrefix(group + ".") } + [group]
    }

    /// The shared folder, or nil when the way the app was installed left the group out. Then the widgets go by what is picked on them.
    static let folder: URL? = {
        let b = Bundle.main, p = b.url(forResource: "embedded", withExtension: "mobileprovision").flatMap { try? Data(contentsOf: $0) }
        return names(profile: p, listed: b.object(forInfoDictionaryKey: "ALTAppGroups") as? [String] ?? []).lazy.compactMap { FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: $0) }.first
    }()

    static func read(_ folder: URL? = WidgetPick.folder) -> WidgetPick? {
        folder.flatMap { try? Data(contentsOf: $0.appendingPathComponent("widget.json")) }.flatMap { try? JSONDecoder().decode(WidgetPick.self, from: $0) }
    }

    /// Keeps a pick, or with nil leaves everything to each widget again. False when it could not be kept.
    static func keep(_ pick: WidgetPick?, _ folder: URL? = WidgetPick.folder) -> Bool {
        guard let f = folder?.appendingPathComponent("widget.json") else { return false }
        guard let pick else {
            try? FileManager.default.removeItem(at: f)
            return !FileManager.default.fileExists(atPath: f.path)
        }
        guard let d = try? JSONEncoder().encode(pick) else { return false }
        return (try? d.write(to: f, options: [.atomic])) != nil
    }
}
