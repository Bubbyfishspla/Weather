import WidgetKit
import SwiftUI
import AppIntents

struct Entry: TimelineEntry {
    let date: Date
    let wx: WX?
    let place: String
    let look: Int
    let loadError: Bool
}

struct Provider: TimelineProvider {
    func entry(_ date: Date, loadError: Bool = false) -> Entry {
        Entry(date: date, wx: Store.wx, place: Store.place, look: Store.look ?? FLYWAY, loadError: loadError)
    }

    func placeholder(in context: Context) -> Entry { entry(Date()) }

    func getSnapshot(in context: Context, completion: @escaping (Entry) -> Void) {
        if context.isPreview || Store.wx != nil {
            completion(entry(Date()))
            return
        }
        Task { @MainActor in
            let ok = await Loader.update(now: Date().ms)
            completion(entry(Date(), loadError: !ok))
        }
    }

    // Each hour the sun moves along its arc, and the Flyway and Cloud frog skies turn from dawn to day to night.
    // The forecast itself is read again every 30 minutes, or when the refresh button is pressed.
    func getTimeline(in context: Context, completion: @escaping (Timeline<Entry>) -> Void) {
        Task { @MainActor in
            let now = Date()
            let ok = await Loader.update(now: now.ms)
            var entries = [entry(now, loadError: !ok)]
            let next = ceil((now.ms + 1000) / 3_600_000) * 3_600_000
            for i in 0..<6 { entries.append(entry(Date(ms: next + Double(i) * 3_600_000), loadError: !ok)) }
            completion(Timeline(entries: entries, policy: .after(now.addingTimeInterval(30 * 60))))
        }
    }
}

// The two buttons on the medium and larger widgets. They run inside the widget, so they need nothing from the app.
struct NextLookIntent: AppIntent {
    static var title: LocalizedStringResource = "Change look"
    static var isDiscoverable: Bool = false
    func perform() async throws -> some IntentResult {
        Store.look = ((Store.look ?? FLYWAY) + 1) % NAMES.count
        return .result()
    }
}

struct RefreshIntent: AppIntent {
    static var title: LocalizedStringResource = "Refresh"
    static var isDiscoverable: Bool = false
    func perform() async throws -> some IntentResult {
        Store.force = true
        return .result()
    }
}

struct WeatherDXWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "WeatherDX", provider: Provider()) { e in
            EntryView(entry: e)
        }
        .configurationDisplayName("Weather DX")
        .description("How warm it is here, and where the sun is.")
        .supportedFamilies([.systemSmall, .systemMedium, .systemLarge, .systemExtraLarge, .accessoryCircular, .accessoryRectangular, .accessoryInline])
        .contentMarginsDisabled()
    }
}

@main
struct WeatherDXWidgets: WidgetBundle {
    var body: some Widget { WeatherDXWidget() }
}
